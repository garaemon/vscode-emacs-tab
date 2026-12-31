"""Summarize scores."""
import json
from dataclasses import dataclass

LIMITS = {
    "low": 10,
    "high": [
        90,
        100,
    ],
}


def summarize(
    scores,
    title="Scores",
):
    try:
        if title:
            text = "\n".join(
                [
                    title,
                    *(score.name for score in scores),
                ]
            )
        else:
            return None
    except TypeError:
        text = title + \
            "failed"
    finally:
        pass
    return text


@dataclass
class Score:
    name: str
    value: int

    def is_high(self):
        # The limit is inclusive.
        for limit in LIMITS["high"]:
            if self.value >= limit:
                print(
                    self.name,
                    limit,
                )
                while True:
                    with open("scores.json") as score_file:
                        data = json.load(score_file)
                        print(data)
