#include "arrow.h"

#include <math.h>
#include <string.h>

#include "theme.h"

/* Paths on a 100x100 grid, y down. Left turns mirror the right ones. */
#define STROKE 12
#define HEAD_LEN 24
#define HEAD_HALF 20

typedef struct { int16_t x, y; } pt;

enum { HEAD = 1, MIRROR = 2, RING = 4, DOT = 8 };

static const pt STRAIGHT[] = {{50, 92}, {50, 30}};
static const pt TURN[] = {{36, 92}, {36, 50}, {68, 50}};
static const pt SLIGHT[] = {{42, 92}, {42, 60}, {64, 36}};
static const pt SHARP[] = {{36, 92}, {36, 32}, {64, 62}};
static const pt UTURN[] = {{66, 92}, {66, 44}, {64, 35}, {57, 28}, {48, 26}, {39, 28}, {32, 35}, {30, 44}, {30, 58}};
static const pt RB_EXIT[] = {{67, 27}, {72, 22}};
static const pt ARRIVE[] = {{50, 92}, {50, 52}};

/* RING: circle (50,44) r24 entered by a stem from below. DOT: destination dot (50,34) r16. */
#define RING_Y 44
#define RING_R 24

typedef struct {
    const char *turn;
    const pt *path;
    uint8_t n;
    uint8_t flags;
} shape_t;

#define PATH(p) p, sizeof p / sizeof p[0]

static const shape_t shapes[] = {
    {"straight", PATH(STRAIGHT), HEAD},
    {"right", PATH(TURN), HEAD},
    {"left", PATH(TURN), HEAD | MIRROR},
    {"slight_right", PATH(SLIGHT), HEAD},
    {"slight_left", PATH(SLIGHT), HEAD | MIRROR},
    {"sharp_right", PATH(SHARP), HEAD},
    {"sharp_left", PATH(SHARP), HEAD | MIRROR},
    {"uturn", PATH(UTURN), HEAD},
    {"roundabout", PATH(RB_EXIT), HEAD | RING},
    {"arrive", PATH(ARRIVE), DOT},
};

typedef struct {
    lv_layer_t *layer;
    lv_area_t box;
    float k;
    int mirror;
} canvas_t;

static float map_x(const canvas_t *c, float x) { return c->box.x1 + (c->mirror ? 100 - x : x) * c->k; }
static float map_y(const canvas_t *c, float y) { return c->box.y1 + y * c->k; }

static void line(const canvas_t *c, float x1, float y1, float x2, float y2)
{
    lv_draw_line_dsc_t d;
    lv_draw_line_dsc_init(&d);
    d.color = lv_color_hex(COLOR_TEXT);
    d.width = (int32_t)(STROKE * c->k);
    d.round_start = d.round_end = 1;
    d.p1.x = map_x(c, x1);
    d.p1.y = map_y(c, y1);
    d.p2.x = map_x(c, x2);
    d.p2.y = map_y(c, y2);
    lv_draw_line(c->layer, &d);
}

static void head(const canvas_t *c, pt from, pt to)
{
    float dx = to.x - from.x, dy = to.y - from.y, len = sqrtf(dx * dx + dy * dy);
    dx /= len;
    dy /= len;
    lv_draw_triangle_dsc_t d;
    lv_draw_triangle_dsc_init(&d);
    d.bg_color = lv_color_hex(COLOR_TEXT);
    d.p[0].x = map_x(c, to.x + dx * HEAD_LEN);
    d.p[0].y = map_y(c, to.y + dy * HEAD_LEN);
    d.p[1].x = map_x(c, to.x - dy * HEAD_HALF);
    d.p[1].y = map_y(c, to.y + dx * HEAD_HALF);
    d.p[2].x = map_x(c, to.x + dy * HEAD_HALF);
    d.p[2].y = map_y(c, to.y - dx * HEAD_HALF);
    lv_draw_triangle(c->layer, &d);
}

/* r: centerline radius */
static void circle(const canvas_t *c, int cy, int r, int width)
{
    lv_draw_arc_dsc_t d;
    lv_draw_arc_dsc_init(&d);
    d.color = lv_color_hex(COLOR_TEXT);
    d.center.x = (int32_t)map_x(c, 50);
    d.center.y = (int32_t)map_y(c, cy);
    d.radius = (uint16_t)((r + width / 2.0f) * c->k);
    d.width = (int32_t)(width * c->k);
    d.start_angle = 0;
    d.end_angle = 360;
    lv_draw_arc(c->layer, &d);
}

static void draw_cb(lv_event_t *e)
{
    lv_obj_t *obj = lv_event_get_target_obj(e);
    const shape_t *s = lv_obj_get_user_data(obj);
    if (!s)
        return;

    canvas_t c = {.layer = lv_event_get_layer(e), .mirror = s->flags & MIRROR};
    lv_obj_get_coords(obj, &c.box);
    c.k = lv_area_get_width(&c.box) / 100.0f;

    for (int i = 1; i < s->n; i++)
        line(&c, s->path[i - 1].x, s->path[i - 1].y, s->path[i].x, s->path[i].y);
    if (s->flags & HEAD)
        head(&c, s->path[s->n - 2], s->path[s->n - 1]);
    if (s->flags & RING) {
        circle(&c, RING_Y, RING_R - STROKE / 2, STROKE);
        line(&c, 50, 92, 50, RING_Y + RING_R);
    }
    if (s->flags & DOT)
        circle(&c, 34, 8, 16); /* width == radius: filled */
}

lv_obj_t *arrow_create(lv_obj_t *parent, int32_t size)
{
    lv_obj_t *obj = lv_obj_create(parent);
    lv_obj_remove_style_all(obj);
    lv_obj_set_size(obj, size, size);
    lv_obj_add_event_cb(obj, draw_cb, LV_EVENT_DRAW_MAIN, NULL);
    return obj;
}

void arrow_set(lv_obj_t *arrow, const char *turn)
{
    const shape_t *s = NULL;
    for (size_t i = 0; i < sizeof shapes / sizeof shapes[0]; i++)
        if (!strcmp(turn, shapes[i].turn))
            s = &shapes[i];
    if (s == lv_obj_get_user_data(arrow))
        return;
    lv_obj_set_user_data(arrow, (void *)s);
    lv_obj_invalidate(arrow);
}
