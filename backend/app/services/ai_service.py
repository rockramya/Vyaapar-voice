"""Gemini extraction with a deterministic, offline fallback."""

import logging
import os
import re
from decimal import Decimal

from app.models.transaction import TransactionType
from app.schemas.ai import TransactionExtraction

logger = logging.getLogger(__name__)

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

_DIGIT_TRANSLATION = str.maketrans(
    "೦೧೨೩೪೫೬೭೮೯०१२३४५६७८९",
    "01234567890123456789",
)
_NUMBER_WORDS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18,
    "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40,
    "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80,
    "ninety": 90,
}


def provider_status() -> dict[str, str]:
    return {"status": "configured" if os.getenv("GEMINI_API_KEY") else "not_configured"}


def _find_amount(text: str) -> Decimal | None:
    normalized = text.translate(_DIGIT_TRANSLATION)
    numeric = re.search(r"(?<!\w)(\d[\d,]*(?:\.\d{1,2})?)(?!\w)", normalized)
    if numeric:
        try:
            value = Decimal(numeric.group(1).replace(",", ""))
            return value if value > 0 else None
        except ArithmeticError:
            return None

    words = normalized.lower().replace("-", " ").split()
    for start, word in enumerate(words):
        if word not in _NUMBER_WORDS:
            continue
        value = 0
        current = 0
        consumed = False
        for token in words[start:]:
            if token in _NUMBER_WORDS:
                current += _NUMBER_WORDS[token]
                consumed = True
            elif token == "hundred" and consumed:
                current = max(current, 1) * 100
            elif token in {"thousand", "lakh", "lac"} and consumed:
                value += max(current, 1) * (1000 if token == "thousand" else 100000)
                current = 0
            elif token == "and" and consumed:
                continue
            else:
                break
        if consumed:
            total = Decimal(value + current)
            if total > 0:
                return total
    return None


def _extract_customer_name(text: str) -> str | None:
    patterns = (
        r"\b(?:from|to|for)\s+([A-Za-z][A-Za-z .'-]{0,70}?)(?=\s+(?:for|on|with|worth|at)\b|[,.!?]|$)",
        r"^\s*([A-Za-z][A-Za-z .'-]{0,50}?)\s+(?:bought|purchased|sold|paid|repaid|gave|took)\b",
    )
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            name = re.sub(r"\s+", " ", match.group(1)).strip(" .,-")
            if name and len(name) <= 120:
                return name
    return None


def _extract_type(text: str) -> TransactionType | None:
    lowered = text.lower()
    if re.search(r"\b(repaid|repayment|paid back|received .{0,35} from|payment from)\b", lowered) or any(
        term in text for term in ("ಮರುಪಾವತಿ", "ಹಣ ಪಡೆದ", "ಪಾವತಿಸಿದ", "वापस किया", "भुगतान मिला", "जमा किया")
    ):
        return TransactionType.REPAYMENT
    if re.search(r"\b(on credit|credit|udhaar|borrowed|owe me|on account)\b", lowered) or any(
        term in text for term in ("ಉಧಾರ", "ಸಾಲಕ್ಕೆ", "ಖಾತೆಗೆ", "उधार", "खाते में", "बाकी में")
    ):
        return TransactionType.CREDIT
    if re.search(r"\b(cash sale|cash|sale|sold|bought|purchased|purchase)\b", lowered) or any(
        term in text for term in ("ನಗದು", "ಮಾರಾಟ", "ಖರೀದಿ", "नकद", "बेचा", "खरीदा", "बिक्री")
    ):
        return TransactionType.CASH_SALE
    return None


def _extract_description(text: str, transaction_type: TransactionType | None) -> str:
    description = text.translate(_DIGIT_TRANSLATION)
    description = re.sub(r"(?:₹|rs\.?|rupees?|ರூಪಾಯಿ|ರೂಪಾಯಿ|रुपये|रुपए)\s*", " ", description, flags=re.IGNORECASE)
    description = re.sub(r"(?<!\w)\d[\d,]*(?:\.\d{1,2})?(?!\w)", " ", description)
    description = re.sub(r"\b(?:[A-Za-z][A-Za-z .'-]{0,40})\s+(?:bought|purchased|sold|paid|repaid|gave|took)\b", " ", description, count=1, flags=re.IGNORECASE)
    remove_terms = (
        r"\b(?:on\s+credit|credit|udhaar|cash\s+sale|cash|sale|sold|bought|purchased|purchase|worth|rupees?|rs\.?)\b",
        r"(?:ಉಧಾರ|ಸಾಲಕ್ಕೆ|ಖಾತೆಗೆ|ನಗದು|ಮಾರಾಟ|ಖರೀದಿ|ರೂಪಾಯಿ|ಉದಾರ)",
        r"(?:ಉಧಾರ|ಸಾಲಕ್ಕೆ|ಖಾತೆಗೆ|ನಗದು|ಮಾರಾಟ|ಖರೀದಿ|ರೂಪಾಯಿ|उधार|खाते में|बाकी में|नकद|बेचा|खरीदा|बिक्री|रुपये|रुपए)",
    )
    for pattern in remove_terms:
        description = re.sub(pattern, " ", description, flags=re.IGNORECASE)
    description = re.sub(r"\b(?:from|to|for|on|in|and|the|a|an|worth)\b", " ", description, flags=re.IGNORECASE)
    description = re.sub(r"[^\w\u0900-\u097F\u0C80-\u0CFF' -]", " ", description)
    description = re.sub(r"\s+", " ", description).strip(" -,.!?\t\n")
    if not description:
        return ""
    if transaction_type == TransactionType.CREDIT:
        return f"{description[:470].rstrip()} purchased"[:500]
    if transaction_type == TransactionType.CASH_SALE:
        return f"{description[:470].rstrip()} sold"[:500]
    if transaction_type == TransactionType.REPAYMENT:
        return f"{description[:470].rstrip()} repayment"[:500]
    return description[:500]


def rule_based_extract(transcript: str) -> TransactionExtraction:
    transaction_type = _extract_type(transcript)
    return TransactionExtraction(
        customer_name=_extract_customer_name(transcript),
        amount=_find_amount(transcript),
        transaction_type=transaction_type,
        description=_extract_description(transcript, transaction_type),
    )


def _gemini_extract(transcript: str, language: str) -> TransactionExtraction:
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
    prompt = (
        "Extract exactly one shop transaction from the transcript. Understand English, Hindi, Kannada, "
        "and mixed-language speech. Do not infer details absent from the transcript. Set unknown values "
        "to null, and set description to a short phrase in the transcript's language. "
        "Use CASH_SALE for money received at the time of sale, CREDIT for a purchase on credit/udhaar, "
        "and REPAYMENT for money a customer pays back. The transaction amount must be a positive number in INR.\n"
        f"Speech recognition locale: {language}\nTranscript: {transcript}"
    )
    response = client.models.generate_content(
        model=os.getenv("GEMINI_MODEL", MODEL),
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=TransactionExtraction,
            temperature=0,
        ),
    )
    if response.parsed is not None:
        parsed = TransactionExtraction.model_validate(response.parsed)
    elif response.text:
        parsed = TransactionExtraction.model_validate_json(response.text)
    else:
        raise ValueError("Gemini returned no structured response")
    return parsed


def extract_transaction(transcript: str, language: str) -> tuple[TransactionExtraction, str, str | None]:
    if not os.getenv("GEMINI_API_KEY"):
        return rule_based_extract(transcript), "rules", "Gemini is not configured; review the rule-based extraction."
    try:
        return _gemini_extract(transcript, language), "gemini", None
    except Exception as exc:  # SDK, network, or response validation errors use the safe local parser.
        logger.warning("Gemini extraction failed; using rule-based fallback (%s)", type(exc).__name__)
        return rule_based_extract(transcript), "rules", "Gemini was unavailable; review the rule-based extraction."
