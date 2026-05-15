import base64
import io
import json
import mimetypes
import os
import re
import zipfile

import requests
from docx import Document
from flask import Flask, jsonify, request
from flask_cors import CORS
from pypdf import PdfReader

app = Flask(__name__)

# Enhanced CORS for Chrome Extension + Localhost
CORS(app, resources={
    r"/*": {
        "origins": ["*"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": False
    }
})

BACKEND_NAME = "Python AI Autofill Backend"
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


def decode_file_data(file_data_base64):
    try:
        return base64.b64decode(file_data_base64)
    except Exception:
        raise ValueError("Failed to decode base64 file content.")


def extract_text_from_file(file_name, file_type, file_data_base64):
    data = decode_file_data(file_data_base64)
    extension = file_name.lower().rsplit(".", 1)[-1] if "." in file_name else file_type.split("/")[-1]

    images = []

    if extension in ["txt", "md", "text"]:
        text = data.decode("utf-8", errors="ignore")

    elif extension == "pdf":
        reader = PdfReader(io.BytesIO(data))
        pages = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(pages)

        # Extract images from PDF
        for page_num, page in enumerate(reader.pages):
            for image_file_object in page.images:
                image_data = image_file_object.data
                image_base64 = base64.b64encode(image_data).decode('utf-8')
                images.append({
                    'data': image_base64,
                    'name': image_file_object.name,
                    'page': page_num + 1
                })

    elif extension == "docx":
        document = Document(io.BytesIO(data))
        text = "\n".join([p.text for p in document.paragraphs])

        # Extract images from DOCX (basic implementation)
        for rel in document.part.rels.values():
            if "image" in rel.reltype:
                image_data = rel.target_part.blob
                image_base64 = base64.b64encode(image_data).decode('utf-8')
                images.append({
                    'data': image_base64,
                    'name': rel.target_ref,
                    'page': 1  # DOCX doesn't have pages
                })

    elif extension == "doc":
        text = data.decode("utf-8", errors="ignore")

    else:
        text = data.decode("utf-8", errors="ignore")

    return {'text': text, 'images': images}


def call_openrouter(api_key, model, messages):
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
        "HTTP-Referer": "http://localhost:5000",
        "X-Title": BACKEND_NAME,
    }

    payload = {
        "model": model,
        "messages": messages,
        "max_tokens": 1200,
    }

    response = requests.post(OPENROUTER_URL, json=payload, headers=headers, timeout=60)
    if response.status_code != 200:
        raise RuntimeError(f"OpenRouter API error {response.status_code}: {response.text}")

    return response.json()


def extract_json_from_text(text):
    text = text.strip()
    # Remove markdown fences
    text = re.sub(r"```(?:json)?", "", text, flags=re.IGNORECASE)
    first = text.find("{")
    last = text.rfind("}")
    if first == -1 or last == -1:
        raise ValueError("No JSON object found in AI response.")
    json_text = text[first:last + 1]
    return json.loads(json_text)


def build_extract_prompt(doc_text):
    return (
        "You are a highly capable resume extraction assistant.\n"
        "Given the content of a resume, CV, or profile document, extract ALL candidate data into a clean JSON object.\n"
        "Return ONLY a valid JSON object and do not include any explanation.\n"
        "If a field is not present, omit it or return an empty string.\n"
        "\n"
        "CRITICAL: Extract EVERY field you find, including:\n"
        "- Contact Info: email, phone, address, city\n"
        "- Full Name: fullName, firstName, lastName\n"
        "- Personal: role, yearsExp, summary\n"
        "- URLs (VERY IMPORTANT): github, linkedin, website, portfolio\n"
        "- Education: university, degree, graduationYear, cgpa (⭐ MUST extract CGPA if present)\n"
        "- Skills: Extract as comma-separated list\n"
        "- Employment: pastCompanies, workHistory, company\n"
        "- Certifications: List all certifications if present\n"
        "\n"
        "JSON Keys to use (extract ALL that are present):\n"
        "fullName, firstName, lastName, email, phone, address, city, linkedin, github, website, portfolio,\n"
        "university, degree, graduationYear, cgpa, certifications, summary,\n"
        "role, company, yearsExp, skills, experience, pastCompanies, workHistory\n"
        "\n"
        "SPECIAL INSTRUCTIONS FOR IMPORTANT FIELDS:\n"
        "⭐ CGPA: Extract the exact CGPA value (e.g., '3.8', '3.8/4.0', '8.5/10'). This is CRITICAL.\n"
        "⭐ GitHub: Extract full GitHub URL (e.g., https://github.com/username or github.com/username)\n"
        "⭐ LinkedIn: Extract full LinkedIn URL (e.g., https://linkedin.com/in/username)\n"
        "⭐ Website/Portfolio: Extract any personal website or portfolio URL\n"
        "⭐ Phone: Extract in format (if present)\n"
        "⭐ Address: Extract city, state, country if available\n"
        "\n"
        "For Employment History:\n"
        "- pastCompanies: Array of company names where candidate worked\n"
        "- workHistory: Array of objects with {company, role, startDate, endDate, description}\n"
        "- If workHistory array is used, still populate 'company' with the most recent company\n"
        "\n"
        "For Skills: Return as single comma-separated string (not an array).\n"
        "\n"
        "IMPORTANT:\n"
        "1. Be thorough - extract EVERY field you find\n"
        "2. For URLs and company names, extract the EXACT text from the resume\n"
        "3. If CGPA is present, ALWAYS include it - do not omit\n"
        "4. If GitHub URL is present, ALWAYS include it\n"
        "5. Preserve formatting for years, dates, and numeric values\n"
        "\n"
        "Document content:\n" + doc_text + "\n"
    )


def build_map_prompt(profile, fields, site_context):
    field_description = "\n".join(
        [f"{i + 1}. label=\"{f.get('label')}\" name=\"{f.get('name')}\" placeholder=\"{f.get('placeholder')}\" type=\"{f.get('type')}\"" for i, f in enumerate(fields)]
    )

    context_block = f"\nSite-specific context: {site_context}\n" if site_context else ""
    return (
        "You are an expert form-filling assistant. Given a user profile and a list of web form fields, return a JSON mapping from field index to the best matching value from the profile.\n"
        "Return ONLY valid JSON with string keys and values. Do not include markdown or commentary.\n"
        "Use the profile values, infer intelligently, and omit fields that do not match.\n\n"
        "User profile:\n" + json.dumps(profile, indent=2) + context_block + "\n"
        "Detected Form Fields:\n" + field_description + "\n"
        "Rules:\n"
        "- Return ONLY valid JSON, no markdown, no explanation\n"
        "- Keys must be the field index (1, 2, 3...) as strings\n"
        "- Values must be strings\n"
        "- If a field does not match your profile, omit it\n"
        "- For file upload fields labeled resume, CV, or profile photo, the extension can attach the stored file automatically. You may omit the value if not needed.\n"
        "- For experience or summary fields, write a 2-3 sentence professional description\n"
        "- For name fields, prefer fullName unless field clearly requests first/last name\n"
        "- Infer location details from address when needed\n"
        "Return JSON only:"
    )


@app.route("/", methods=["GET"])
def root():
    return jsonify({"success": True, "message": "Python AI Autofill backend is running."})


@app.route("/ai/extract", methods=["POST"])
def ai_extract():
    data = request.get_json(force=True)
    api_key = (data.get("apiKey") or os.environ.get("OPENROUTER_API_KEY") or "").strip()
    model = data.get("model", "openai/gpt-4o-mini")
    file_name = data.get("fileName", "document.txt")
    file_type = data.get("fileType", "text/plain")
    file_data = data.get("fileData")

    if not api_key:
        return jsonify({"success": False, "error": "Missing API key. Get one at openrouter.ai"}), 400
    if not file_data:
        return jsonify({"success": False, "error": "Missing file data."}), 400

    try:
        print(f"Processing file: {file_name} ({file_type})")
        
        extracted = extract_text_from_file(file_name, file_type, file_data)
        raw_text = extracted['text']
        images = extracted['images']
        
        if not raw_text.strip():
            raise ValueError("Could not extract text from the uploaded file. Try a different format (PDF, DOCX, TXT).")

        print(f"Extracted {len(raw_text)} characters of text")
        print(f"Found images: {len(images)}")
        
        prompt = build_extract_prompt(raw_text)
        print(f"Calling OpenRouter API with model: {model}")
        
        response_json = call_openrouter(api_key, model, [{"role": "user", "content": prompt}])
        ai_text = response_json["choices"][0]["message"]["content"]
        profile = extract_json_from_text(ai_text)

        print(f"Successfully extracted profile with {len(profile)} fields")
        return jsonify({"success": True, "profile": profile, "images": images})
    except RuntimeError as api_err:
        print(f"API Error: {str(api_err)}")
        return jsonify({"success": False, "error": f"API Error: {str(api_err)}"}), 500
    except ValueError as val_err:
        print(f"Value Error: {str(val_err)}")
        return jsonify({"success": False, "error": str(val_err)}), 400
    except Exception as ex:
        print(f"Error: {str(ex)}")
        import traceback
        traceback.print_exc()
        return jsonify({"success": False, "error": f"Server error: {str(ex)}"}), 500


@app.route("/ai/map", methods=["POST"])
def ai_map():
    data = request.get_json(force=True)
    api_key = (data.get("apiKey") or os.environ.get("OPENROUTER_API_KEY") or "").strip()
    model = data.get("model", "openai/gpt-4o-mini")
    profile = data.get("profile")
    fields = data.get("fields", [])
    site_context = data.get("siteContext", "")

    if not api_key:
        return jsonify({"success": False, "error": "Missing API key."}), 400
    if not profile or not isinstance(profile, dict):
        return jsonify({"success": False, "error": "Missing profile data."}), 400
    if not isinstance(fields, list) or len(fields) == 0:
        return jsonify({"success": False, "error": "Missing form fields."}), 400

    try:
        prompt = build_map_prompt(profile, fields, site_context)
        response_json = call_openrouter(api_key, model, [{"role": "user", "content": prompt}])
        ai_text = response_json["choices"][0]["message"]["content"]
        result = extract_json_from_text(ai_text)
        return jsonify({"success": True, "mapping": result})
    except Exception as ex:
        return jsonify({"success": False, "error": str(ex)}), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
