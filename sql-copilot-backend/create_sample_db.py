"""
create_sample_db.py
-------------------
Run this ONCE to create a realistic demo SQLite database.
The database contains three related tables with realistic business data
so you can immediately test SQL generation without needing a real database.

Tables created:
  products  (50 rows)  — product catalog with name, category, price, stock
  customers (200 rows) — customer list with name, email, city, join date
  orders    (500 rows) — order transactions linking customers and products

Usage:
    python create_sample_db.py

Output:
    sample.db in the current folder
"""

import sqlite3
import random
import datetime
import os


def create_database(db_path: str = "sample.db"):
    # Remove existing DB so we always start fresh
    if os.path.exists(db_path):
        os.remove(db_path)
        print(f"[INFO] Removed existing {db_path}")

    conn = sqlite3.connect(db_path)
    cur  = conn.cursor()

    # ── Create tables ──────────────────────────────────────────────────────
    cur.executescript("""
        CREATE TABLE products (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            category    TEXT    NOT NULL,
            price       REAL    NOT NULL,
            stock       INTEGER NOT NULL,
            created_at  TEXT    NOT NULL
        );

        CREATE TABLE customers (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL,
            email       TEXT NOT NULL UNIQUE,
            city        TEXT NOT NULL,
            joined_date TEXT NOT NULL
        );

        CREATE TABLE orders (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id  INTEGER NOT NULL,
            product_id   INTEGER NOT NULL,
            quantity     INTEGER NOT NULL,
            total_price  REAL    NOT NULL,
            order_date   TEXT    NOT NULL,
            status       TEXT    NOT NULL,
            FOREIGN KEY (customer_id) REFERENCES customers(id),
            FOREIGN KEY (product_id)  REFERENCES products(id)
        );
    """)

    # ── Seed products ──────────────────────────────────────────────────────
    categories   = ["Electronics", "Clothing", "Books", "Home & Garden", "Sports", "Toys", "Beauty"]
    product_names = {
        "Electronics":   ["Wireless Headphones", "Bluetooth Speaker", "Smart Watch", "USB Hub", "Webcam",
                           "Mechanical Keyboard", "Gaming Mouse", "Monitor Stand", "Phone Charger", "Laptop Stand"],
        "Clothing":       ["Running Shoes", "Casual T-Shirt", "Denim Jeans", "Winter Jacket", "Sports Shorts",
                           "Cotton Socks", "Baseball Cap", "Leather Belt", "Wool Sweater", "Rain Coat"],
        "Books":          ["Python Programming", "Data Science Handbook", "Clean Code", "The Pragmatic Programmer",
                           "Design Patterns", "Machine Learning", "SQL for Beginners", "React Cookbook",
                           "DevOps Handbook", "System Design"],
        "Home & Garden":  ["Coffee Maker", "Air Purifier", "LED Desk Lamp", "Yoga Mat", "Plant Pot",
                           "Wall Clock", "Pillow Set", "Storage Box", "Curtains", "Picture Frame"],
        "Sports":         ["Resistance Bands", "Jump Rope", "Foam Roller", "Water Bottle", "Gym Gloves",
                           "Knee Pads", "Tennis Balls", "Badminton Set", "Swimming Goggles", "Dumbbell Set"],
        "Toys":           ["Building Blocks", "Remote Car", "Puzzle Set", "Board Game", "Action Figure",
                           "Art Kit", "Science Kit", "Dollhouse", "Train Set", "Card Game"],
        "Beauty":         ["Face Serum", "Lip Balm", "Sunscreen SPF50", "Hair Mask", "Body Lotion",
                           "Eye Cream", "Face Wash", "Moisturiser", "Perfume", "Nail Polish"],
    }

    products_data = []
    pid = 1
    base_date = datetime.date(2023, 1, 1)
    for cat, names in product_names.items():
        for name in names:
            price      = round(random.uniform(9.99, 499.99), 2)
            stock      = random.randint(0, 500)
            created_at = (base_date + datetime.timedelta(days=random.randint(0, 365))).isoformat()
            products_data.append((name, cat, price, stock, created_at))
            pid += 1

    cur.executemany(
        "INSERT INTO products (name, category, price, stock, created_at) VALUES (?,?,?,?,?)",
        products_data
    )
    print(f"[INFO] Inserted {len(products_data)} products")

    # ── Seed customers ─────────────────────────────────────────────────────
    cities      = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad",
                   "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Surat"]
    first_names = ["Aarav","Vivaan","Aditya","Vihaan","Arjun","Sai","Reyansh","Ayaan","Krishna",
                   "Ishaan","Priya","Ananya","Isha","Kavya","Pooja","Sneha","Divya","Meera","Nisha","Riya"]
    last_names  = ["Sharma","Verma","Patel","Singh","Kumar","Gupta","Mehta","Joshi","Rao","Nair"]

    customers_data = []
    used_emails    = set()
    for i in range(1, 201):
        fn    = random.choice(first_names)
        ln    = random.choice(last_names)
        email = f"{fn.lower()}.{ln.lower()}{i}@email.com"
        while email in used_emails:
            email = f"{fn.lower()}.{ln.lower()}{i}x@email.com"
        used_emails.add(email)
        city  = random.choice(cities)
        joined = (datetime.date(2022, 1, 1) + datetime.timedelta(days=random.randint(0, 730))).isoformat()
        customers_data.append((f"{fn} {ln}", email, city, joined))

    cur.executemany(
        "INSERT INTO customers (name, email, city, joined_date) VALUES (?,?,?,?)",
        customers_data
    )
    print(f"[INFO] Inserted {len(customers_data)} customers")

    # ── Seed orders ────────────────────────────────────────────────────────
    statuses     = ["completed", "completed", "completed", "pending", "cancelled", "refunded"]
    orders_data  = []
    num_products  = len(products_data)

    for _ in range(500):
        customer_id = random.randint(1, 200)
        product_id  = random.randint(1, num_products)
        quantity    = random.randint(1, 5)
        unit_price  = products_data[product_id - 1][2]   # price column
        total_price = round(unit_price * quantity, 2)
        order_date  = (datetime.date(2024, 1, 1) + datetime.timedelta(days=random.randint(0, 364))).isoformat()
        status      = random.choice(statuses)
        orders_data.append((customer_id, product_id, quantity, total_price, order_date, status))

    cur.executemany(
        "INSERT INTO orders (customer_id, product_id, quantity, total_price, order_date, status) VALUES (?,?,?,?,?,?)",
        orders_data
    )
    print(f"[INFO] Inserted {len(orders_data)} orders")

    conn.commit()
    conn.close()

    size_kb = os.path.getsize(db_path) // 1024
    print(f"\n[SUCCESS] {db_path} created ({size_kb} KB)")
    print("          Tables: products, customers, orders")
    print("          Ready to test SQL generation!\n")


if __name__ == "__main__":
    create_database()
