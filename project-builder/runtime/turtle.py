"""Turtle geometry for the school browser runner.

Tk windows and event loops are intentionally not implemented.
"""
import colorsys as _colorsys
import json as _json
import math as _math

_emit = None
_batch = []
_counts = 0
_limit = 8000
_mode = 1.0
_next = 0
_default = None


class TurtleGraphicsError(ValueError):
    pass


def _flush():
    global _batch
    if _batch and _emit is not None:
        _emit(_json.dumps(_batch, ensure_ascii=False, separators=(",", ":")))
    _batch = []


def _draw(owner, action, *values):
    global _counts
    if _counts >= _limit:
        return
    _counts += 1
    _batch.append([owner, [action, *values]])
    if len(_batch) >= 50 or action == "fill":
        _flush()


def _number(x):
    x = float(x)
    if not _math.isfinite(x) or abs(x) >= 1e7:
        raise TurtleGraphicsError("Координата чи розмір виходить за межі цієї моделі.")
    return x


def _color(*args):
    if len(args) == 1 and isinstance(args[0], str):
        return args[0][:100]
    if len(args) == 1:
        args = tuple(args[0])
    if len(args) != 3:
        raise TurtleGraphicsError("Колір: назва або три компоненти RGB.")
    parts = [_number(x) for x in args]
    if min(parts) < 0 or max(parts) > _mode:
        raise TurtleGraphicsError("Компоненти RGB не відповідають поточному colormode().")
    return "#%02x%02x%02x" % tuple(round(x * 255 / _mode) for x in parts)


class Vec2D(tuple):
    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))
    def __add__(self, other):
        return Vec2D(self[0] + other[0], self[1] + other[1])
    def __sub__(self, other):
        return Vec2D(self[0] - other[0], self[1] - other[1])
    def __mul__(self, scale):
        return Vec2D(self[0] * scale, self[1] * scale)
    __rmul__ = __mul__
    def __abs__(self):
        return _math.hypot(*self)


class Turtle:
    def __init__(self, shape="classic", undobuffersize=1000, visible=True):
        global _next
        _next += 1
        self._id = _next
        self._shape = shape
        self._visible = bool(visible)
        self._init()
    def _init(self):
        self._x = self._y = self._heading = 0.0
        self._full = 360.0
        self._pen = True
        self._pc = self._fc = "black"
        self._width = 1
        self._speed = 3
        self._fill = None
    def _to(self, x, y):
        x, y = _number(x), _number(y)
        if self._pen:
            _draw(self._id, "line", self._x, self._y, x, y, self._pc, self._width)
        if self._fill is not None and len(self._fill) < 3000:
            self._fill.append((x,y))
        self._x, self._y = x, y
    def forward(self, distance):
        rad = _math.radians(self._heading)
        d = _number(distance)
        self._to(self._x + d * _math.cos(rad), self._y + d * _math.sin(rad))
    fd = forward
    def backward(self, distance):
        self.forward(-_number(distance))
    back = bk = backward
    def left(self, angle):
        self._heading = (self._heading + _number(angle) * 360 / self._full) % 360
    lt = left
    def right(self, angle):
        self.left(-_number(angle))
    rt = right
    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._to(x, y)
    setposition = setpos = goto
    def setx(self, x):
        self._to(x, self._y)
    def sety(self, y):
        self._to(self._x, y)
    def setheading(self, to_angle):
        self._heading = _number(to_angle) * 360 / self._full % 360
    seth = setheading
    def heading(self):
        return self._heading * self._full / 360
    def home(self):
        self._to(0, 0)
        self._heading = 0
    def position(self):
        return Vec2D(self._x, self._y)
    pos = position
    def xcor(self):
        return self._x
    def ycor(self):
        return self._y
    def degrees(self, fullcircle=360.0):
        value = _number(fullcircle)
        if value <= 0:
            raise TurtleGraphicsError("Повний кут має бути додатним.")
        self._full = value
    def radians(self):
        self._full = 2 * _math.pi
    def towards(self, x, y=None):
        if isinstance(x, Turtle):
            x, y = x.position()
        elif y is None:
            x, y = x
        return (_math.degrees(_math.atan2(y-self._y, x-self._x)) % 360) * self._full / 360
    def distance(self, x, y=None):
        if isinstance(x, Turtle):
            x, y = x.position()
        elif y is None:
            x, y = x
        return _math.hypot(x-self._x, y-self._y)
    def penup(self):
        self._pen = False
    pu = up = penup
    def pendown(self):
        self._pen = True
    pd = down = pendown
    def isdown(self):
        return self._pen
    def pensize(self, width=None):
        if width is None:
            return self._width
        width = _number(width)
        if width <= 0:
            raise TurtleGraphicsError("Ширина лінії має бути додатною.")
        self._width = width
    width = pensize
    def speed(self, speed=None):
        if speed is None:
            return self._speed
        names = {"fastest":0,"fast":10,"normal":6,"slow":3,"slowest":1}
        value = names.get(speed,speed) if isinstance(speed,str) else speed
        value = _number(value)
        self._speed = round(value) if .5 < value < 10.5 else 0
    def pencolor(self, *args):
        if not args:
            return self._pc
        self._pc = _color(*args)
    def fillcolor(self, *args):
        if not args:
            return self._fc
        self._fc = _color(*args)
    def color(self, *args):
        if not args:
            return self._pc, self._fc
        if len(args) == 2:
            self._pc, self._fc = (_color(c) for c in args)
        else:
            self._pc = self._fc = _color(*args)
    def begin_fill(self):
        self._fill = [self.position()]
    def end_fill(self):
        path, self._fill = self._fill, None
        if path is not None and len(path) >= 3:
            _draw(self._id,"fill",path,self._fc)
            if self._pen:
                for a,b in zip(path,path[1:]):
                    _draw(self._id,"line",*a,*b,self._pc,self._width)
    def filling(self):
        return self._fill is not None
    def circle(self, radius, extent=None, steps=None):
        radius = _number(radius)
        if not radius:
            return
        extent = 360.0 if extent is None else _number(extent) / self._full * 360
        if steps is None:
            steps = max(1, min(720, _math.ceil(abs(extent)/6)))
        else:
            steps = int(steps)
        if steps <= 0 or steps > 3000:
            raise TurtleGraphicsError("Кількість кроків дуги поза межами цієї моделі.")
        start = _math.radians(self._heading)
        sign = 1 if radius >= 0 else -1
        center_x = self._x - _math.sin(start)*radius
        center_y = self._y + _math.cos(start)*radius
        for i in range(1,steps+1):
            rad = start + _math.radians(sign*extent*i/steps)
            self._to(center_x+_math.sin(rad)*radius, center_y-_math.cos(rad)*radius)
        self._heading = (self._heading + sign*extent) % 360
    def dot(self, size=None, *color):
        if isinstance(size,(str,tuple,list)):
            color,size = (size,),None
        d = _number(size) if size is not None else max(4,self._width+4,self._width*2)
        _draw(self._id,"dot",self._x,self._y,d,_color(*color) if color else self._pc)
    def write(self, arg, move=False, align="left", font=("Arial",8,"normal")):
        size = font[1] if isinstance(font,(list,tuple)) and len(font)>1 else 14
        _draw(self._id,"text",self._x,self._y,str(arg)[:500],align,self._pc,_number(size))
        if move:
            self._x += len(str(arg)[:500])*_number(size)*.52
    def clear(self):
        _draw(self._id,"clear")
    def reset(self):
        self.clear()
        self._init()
    def hideturtle(self):
        self._visible = False
    ht = hideturtle
    def showturtle(self):
        self._visible = True
    st = showturtle
    def isvisible(self):
        return self._visible
    def shape(self, shape=None):
        if shape is None:
            return self._shape
        self._shape = shape
    def shapesize(self, stretch_wid=None, stretch_len=None, outline=None):
        return (1,1,1) if stretch_wid is None else None
    turtlesize = shapesize
    def getscreen(self):
        return Screen()
    def getturtle(self):
        return self
    getpen = getturtle
    def clone(self):
        other = Turtle(self._shape,visible=self._visible)
        for key,val in self.__dict__.items():
            if key != "_id":
                setattr(other,key,val[:] if isinstance(val,list) else val)
        return other


class _Screen:
    def __init__(self):
        self._width, self._height, self._bg = 640, 420, "white"
    def setup(self,width=.75,height=.75,startx=None,starty=None):
        w,h = _number(width), _number(height)
        w = w*640 if 0 < w <= 1 else w
        h = h*420 if 0 < h <= 1 else h
        self._width,self._height=max(200,min(1000,round(w))),max(160,min(800,round(h)))
        _draw(0,"size",self._width,self._height)
    def screensize(self,canvwidth=None,canvheight=None,bg=None):
        if canvwidth is None and canvheight is None and bg is None:
            return self._width,self._height
        self.setup(canvwidth or self._width,canvheight or self._height)
        if bg is not None:
            self.bgcolor(bg)
    def window_width(self):
        return self._width
    def window_height(self):
        return self._height
    def setworldcoordinates(self,llx,lly,urx,ury):
        x,y,u,v=map(_number,(llx,lly,urx,ury))
        if u <= x or v <= y:
            raise TurtleGraphicsError("Некоректні межі полотна.")
        _draw(0,"world",x,y,u,v)
    def bgcolor(self,*args):
        if not args:
            return self._bg
        self._bg=_color(*args)
        _draw(0,"bg",self._bg)
    def colormode(self,cmode=None):
        global _mode
        if cmode is None:
            return _mode
        if cmode not in (1,255):
            raise TurtleGraphicsError("colormode() приймає 1.0 або 255.")
        _mode=float(cmode)
    def title(self,titlestring=None):
        return titlestring
    def delay(self,delay=None):
        return 0
    def tracer(self,n=None,delay=None):
        return 0 if n is None else None
    def update(self):
        _flush()
    def clearscreen(self):
        _draw(0,"reset")
    clear = resetscreen = clearscreen
    def mainloop(self):
        _flush()
    done = exitonclick = bye = mainloop


_screen = _Screen()


def Screen():
    return _screen


def _get():
    global _default
    if _default is None:
        _default = Turtle()
    return _default


def _bind(name, factory):
    def handler(*args, **kwargs):
        return getattr(factory(),name)(*args,**kwargs)
    handler.__name__ = name
    return handler


_pen_methods = ("forward fd backward back bk left lt right rt goto setpos setposition setx sety setheading seth heading home position pos xcor ycor degrees radians towards distance penup pu up pendown pd down isdown pensize width speed pencolor fillcolor color begin_fill end_fill filling circle dot write clear reset hideturtle ht showturtle st isvisible shape shapesize turtlesize getscreen getturtle getpen").split()
_screen_methods = ("setup screensize window_width window_height setworldcoordinates bgcolor colormode title delay tracer update clearscreen resetscreen mainloop done exitonclick bye").split()

for _name in _pen_methods:
    globals()[_name] = _bind(_name,_get)
for _name in _screen_methods:
    globals()[_name] = _bind(_name,Screen)

Pen = RawTurtle = Turtle
__all__ = ["Turtle","Pen","RawTurtle","Screen","TurtleGraphicsError","Vec2D"] + _pen_methods + _screen_methods
