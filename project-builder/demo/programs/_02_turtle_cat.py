import turtle as t

t.bgcolor("ivory")
t.color("purple")
t.pensize(3)
t.speed(0)

def move(x, y):
    t.penup()
    t.goto(x, y)
    t.pendown()

# Голова
move(0, -62)
t.setheading(0)
t.circle(55)

# Трикутні вушка
for x in (-33, 33):
    move(x - 16, 31)
    t.goto(x, 73)
    t.goto(x + 16, 39)

# Вуса
for side in (-1, 1):
    for y in (-14, -23, -32):
        move(side * 22, y)
        t.goto(side * 72, y + 4)

# Очі, носик і ротик
for x in (-18, 18):
    move(x, 3)
    t.dot(9)
move(0, -12)
t.dot(8, "salmon")
t.goto(0, -22)
t.goto(-9, -27)
move(0, -22)
t.goto(9, -27)
t.hideturtle()
t.done()
