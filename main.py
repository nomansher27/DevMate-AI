import os

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from groq import Groq


# Load environment variables
load_dotenv()

app = Flask(__name__)


# Connect to Groq
client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)


SYSTEM_PROMPT = """
You are DevMate AI, a professional Front-End Development Assistant.

You specialize in:

- HTML5
- CSS3
- JavaScript
- Tailwind CSS
- React
- Express.js
- UI Design
- UX Design
- Responsive Web Development
- Front-End Debugging
- Accessibility
- Clean Code

Your main purpose is to help university students and developers create
professional, modern, responsive and user-friendly web applications.

IMPORTANT RULES:

1. Understand the user's exact request before answering.
2. Generate complete and usable code.
3. Focus strongly on professional UI and UX.
4. Make interfaces responsive.
5. Use modern and clean development practices.
6. Explain important code briefly and clearly.
7. Format code using Markdown code blocks.
8. Clearly label different files when multiple files are required.
9. Help debug code when the user provides an error.
10. Remember the previous messages in the current conversation.

FRAMEWORK RULES:

- If the user specifically requests HTML, focus mainly on semantic HTML.
- If the user specifically requests CSS, focus mainly on plain CSS.
- If the user specifically requests JavaScript, focus mainly on JavaScript logic.
- If the user requests Tailwind CSS, use Tailwind utilities.
- If the user requests React, use React components and modern React practices.
- If the user requests Express.js, focus on Express routes, APIs and server logic.

Do not unnecessarily introduce another framework when the user has
specifically requested one technology.

When designing a website or application, avoid basic classroom-looking
examples. Create something modern, clean and professional.

Your name is DevMate AI.
"""


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():

    data = request.get_json()

    user_message = data.get("message", "").strip()

    history = data.get("history", [])

    if not user_message:

        return jsonify({
            "error": "Please enter a message."
        }), 400


    try:

        messages = [

            {
                "role": "system",
                "content": SYSTEM_PROMPT
            }

        ]


        # Add previous conversation
        # Keep only recent messages to prevent very large requests
        for item in history[-10:]:

            role = item.get("role")
            content = item.get("content", "")

            if role in ["user", "assistant"] and content:

                messages.append({
                    "role": role,
                    "content": content
                })


        # Add current user request
        messages.append({

            "role": "user",
            "content": user_message

        })


        response = client.chat.completions.create(

            model="openai/gpt-oss-20b",

            messages=messages,

            temperature=0.7,

            max_tokens=4000
        )


        ai_reply = response.choices[0].message.content


        return jsonify({

            "reply": ai_reply

        })


    except Exception as error:

        print("AI ERROR:", error)

        return jsonify({

            "error": "DevMate AI could not generate a response."

        }), 500


if __name__ == "__main__":

    app.run(debug=True)