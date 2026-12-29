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
