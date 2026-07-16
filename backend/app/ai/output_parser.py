from pydantic import BaseModel, Field


class SuggestedQuestions(BaseModel):
    suggestions: list[str] = Field(
        min_length=2,
        max_length=4,
        description=(
            "2 to 4 short follow-up questions the USER might naturally ask next, written in "
            "first person as if the user is typing them. Base them on the assistant's reply and "
            "the user's financial snapshot. Never phrase them as something the assistant would "
            "ask the user. Keep each under ~10 words."
        ),
    )
