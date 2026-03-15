import json
import logging
from django.conf import settings

logger = logging.getLogger(__name__)

CLASSIFY_PROMPT = """You are a support ticket classifier for a software company.

Given the ticket description below, determine the most appropriate:
1. category — must be exactly one of: billing, technical, account, general
2. priority — must be exactly one of: low, medium, high, critical

Guidelines:
- billing: payment issues, invoices, subscriptions, refunds
- technical: bugs, errors, crashes, performance problems, integrations
- account: login issues, password resets, permissions, profile changes
- general: feature requests, general questions, feedback

Priority guidelines:
- critical: system down, data loss, security breach, cannot work at all
- high: major feature broken, significant impact on workflow
- medium: partial functionality affected, workaround exists
- low: minor inconvenience, cosmetic issues, general questions

Respond ONLY with a valid JSON object — no markdown, no explanation:
{"category": "<category>", "priority": "<priority>"}

Ticket description:
{description}"""


def classify_ticket(description: str) -> dict:
    """
    Call Google Gemini to classify a ticket description.
    Returns dict with suggested_category and suggested_priority.
    Falls back to defaults on any error.
    """
    if not settings.GEMINI_API_KEY:
        logger.warning("GEMINI_API_KEY not set — skipping classification")
        return {"suggested_category": "general", "suggested_priority": "medium"}

    try:
        import google.generativeai as genai

        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")  # Free tier model
        response = model.generate_content(
            CLASSIFY_PROMPT.format(description=description.strip())
        )
        raw = response.text.strip()

        # Strip markdown code fences if Gemini wraps the JSON
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()

        result = json.loads(raw)

        valid_categories = {"billing", "technical", "account", "general"}
        valid_priorities = {"low", "medium", "high", "critical"}

        category = result.get("category", "general").lower()
        priority = result.get("priority", "medium").lower()

        if category not in valid_categories:
            category = "general"
        if priority not in valid_priorities:
            priority = "medium"

        return {"suggested_category": category, "suggested_priority": priority}

    except json.JSONDecodeError as e:
        logger.error("LLM returned invalid JSON: %s", e)
    except Exception as e:
        logger.error("LLM classification failed: %s", e)

    return {"suggested_category": "general", "suggested_priority": "medium"}
