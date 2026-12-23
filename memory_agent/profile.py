"""English profile slots, canonical storage text and answer normalization."""
import re

LABELS = {
    "name": "The user's name is",
    "location": "The user's current location is",
    "occupation": "The user's occupation is",
    "language": "The user's favourite programming language is",
}

PATTERNS = [
    (
        "location",
        r"(?:I|You|The user) (?:have |has )?moved (?:from .+? )?to (.+)"
    ),
    (
        "location",
        r"(?:I (?:currently )?live in|You (?:currently )?live in|The user(?: currently)? lives in|The user's (?:current )?location is) (.+)"
    ),
    (
        "name",
        r"(?:My name is|Your name is|The user's name is) (.+)"
    ),
    (
        "occupation",
        r"(?:I (?:now )?work as|You work as|The user works as|The user's occupation is) (?:an? )?(.+)"
    ),
    (
        "occupation",
        r"occupation:\s*(.+)"
    ),
    (
        "language",
        r"(?:My|Your|The user's) favou?rite programming language is (.+)"
    ),
    (
        "language",
        r"favou?rite_programming_language_is_(.+)"
    ),
]

INVALID = {
    "fact1",
    "fact2",
    "fact3",
    "fact 1",
    "fact 2",
    "fact 3",
    "none",
    "null",
    "placeholder",
    "unknown",
}

SCHEMA = {
    "type": "object",
    "properties": {
        "facts": {
            "type": "array",
            "items": {
                "type": "string"
            }
        }
    },
    "required": ["facts"],
    "additionalProperties": False
}


def norm(value):
    return " ".join(
        value.strip().rstrip(".!?").casefold().split()
    )


def parse_slot(text):
    text = text.strip().rstrip(".!").strip()
    if "?" in text or "\n" in text or "\r" in text:
        return None
    for slot, pattern in PATTERNS:
        match = re.fullmatch(
            pattern,
            text,
            flags=re.IGNORECASE
        )
        if match:
            value = match.group(1).strip()
            # Avoid treating compound statements
            # as a single profile value.
            if (
                not value
                or len(value) > 120
                or re.match(r"(?:not|no longer)\b", value, re.I)
                or re.search(r"\b(?:but|and)\s+(?:now |currently )?(?:live|work|moved|prefer)\b", value, re.I)
                or re.search(
                    r"[.!?;]|\band\s+(?:I|my|the user|you)\b",
                    value,
                    re.I
                )
            ):
                return None
            if slot == "name" and not re.fullmatch(
                r"[\w][\w .'-]{0,80}",
                value
            ):
                return None
            if norm(value) in INVALID:
                return None
            return slot, value
    return None


def canonical(slot, value):
    return (
        f"{LABELS[slot]} "
        f"{value.strip().rstrip('.')}."
    )
