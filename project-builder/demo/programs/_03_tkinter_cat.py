import tkinter as tk

root = tk.Tk()
root.title("Нагодуй котика")
root.geometry("340x240")
root.configure(bg="#fff8e8")
fish_count = 0

cat = tk.Label(root, text="🐈", font=("Segoe UI Emoji", 44), bg="#fff8e8")
cat.pack(pady=12)
score = tk.Label(root, text="Рибок: 0", font=("Arial", 16), bg="#fff8e8")
score.pack()

def feed():
    global fish_count
    fish_count += 1
    score.config(text=f"Рибок: {fish_count}")

tk.Button(root, text="Дати рибку", command=feed, padx=12).pack(pady=15)
root.mainloop()
