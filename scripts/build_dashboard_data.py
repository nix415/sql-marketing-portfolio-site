"""Build src/data/customers.json for the on-site dashboard.

Loads data/customer_segmentation_data.csv into an in-memory SQLite table named
`customers`, then exports one compact row per customer. The two window-function
fields (income quartile and RFM tier) are computed in SQL with the same logic
as public/queries/04 and 05, so the dashboard matches the published queries.

Usage: python3 scripts/build_dashboard_data.py
"""

import csv
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "customer_segmentation_data.csv"
OUTPUT = ROOT / "src" / "data" / "customers.json"

CHANNELS = ["Electronics", "Sports", "Home & Garden", "Groceries", "Clothing"]
GENDERS = ["Female", "Male", "Other"]

EXPORT_SQL = """
WITH scored AS (
    SELECT
        *,
        NTILE(4) OVER (ORDER BY income)                    AS income_quartile,
        NTILE(3) OVER (ORDER BY membership_years DESC)     AS r_score,
        NTILE(3) OVER (ORDER BY purchase_frequency ASC)    AS f_score,
        NTILE(3) OVER (ORDER BY last_purchase_amount ASC)  AS m_score
    FROM customers
)
SELECT
    preferred_category,
    gender,
    CASE
        WHEN age < 25              THEN 0
        WHEN age BETWEEN 25 AND 34 THEN 1
        WHEN age BETWEEN 35 AND 44 THEN 2
        WHEN age BETWEEN 45 AND 54 THEN 3
        ELSE 4
    END AS age_group,
    spending_score,
    membership_years,
    purchase_frequency,
    last_purchase_amount,
    income_quartile - 1 AS income_tier,
    CASE
        WHEN (r_score + f_score + m_score) >= 7 THEN 0
        WHEN (r_score + f_score + m_score) >= 5 THEN 1
        ELSE 2
    END AS rfm_tier
FROM scored
ORDER BY id;
"""


def main() -> None:
    con = sqlite3.connect(":memory:")
    con.execute(
        """CREATE TABLE customers (
            id INTEGER, age INTEGER, gender TEXT, income INTEGER,
            spending_score INTEGER, membership_years INTEGER,
            purchase_frequency INTEGER, preferred_category TEXT,
            last_purchase_amount REAL
        )"""
    )
    with SOURCE.open(newline="") as f:
        rows = [tuple(r.values()) for r in csv.DictReader(f)]
    con.executemany("INSERT INTO customers VALUES (?,?,?,?,?,?,?,?,?)", rows)

    out = [
        [CHANNELS.index(channel), GENDERS.index(gender), *rest]
        for channel, gender, *rest in con.execute(EXPORT_SQL)
    ]
    OUTPUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(f"Wrote {len(out)} customers to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
