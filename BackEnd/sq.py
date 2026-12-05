import sqlite3


db_path = 'хакатон/BackEnd/CompanyofVolonteer.db' 

conn = sqlite3.connect(db_path)
cursor = conn.cursor()
cursor.execute("UPDATE accounts SET role = 'admin' WHERE id = 2")

conn.commit()
print("Готово! Роль обновлена.")
conn.close()