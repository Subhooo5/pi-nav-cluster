#include "ui.h"

#include <stdlib.h>
#include <string.h>
#include <time.h>

#include "arrow.h"
#include "lvgl.h"
#include "theme.h"

#define W 480
#define H 320
#define TOP_H 36
#define LEFT_W 288 /* 60% */
#define BODY_H (H - TOP_H - 1)

static struct {
    lv_obj_t *ble_icon, *ble_dot, *clock, *eta;
    lv_obj_t *nav, *arrow, *dist, *dist_unit, *street, *speed, *fuel_pct, *fuel_bar, *batt;
    lv_obj_t *idle, *fuel_arc, *fuel_val, *batt_arc, *batt_val;
} ui;

static int navigating, has_eta;

static lv_obj_t *box(lv_obj_t *parent, int32_t x, int32_t y, int32_t w, int32_t h)
{
    lv_obj_t *obj = lv_obj_create(parent);
    lv_obj_remove_style_all(obj);
    lv_obj_set_pos(obj, x, y);
    lv_obj_set_size(obj, w, h);
    return obj;
}

static lv_obj_t *fill(lv_obj_t *parent, int32_t x, int32_t y, int32_t w, int32_t h, uint32_t color)
{
    lv_obj_t *obj = box(parent, x, y, w, h);
    lv_obj_set_style_bg_color(obj, lv_color_hex(color), 0);
    lv_obj_set_style_bg_opa(obj, LV_OPA_COVER, 0);
    return obj;
}

static lv_obj_t *label(lv_obj_t *parent, const lv_font_t *font, uint32_t color, const char *text)
{
    lv_obj_t *obj = lv_label_create(parent);
    lv_obj_set_style_text_font(obj, font, 0);
    lv_obj_set_style_text_color(obj, lv_color_hex(color), 0);
    lv_label_set_text(obj, text);
    return obj;
}

static void top_strip(lv_obj_t *scr)
{
    ui.ble_icon = label(scr, FONT_M, COLOR_TEXT_DIM, LV_SYMBOL_BLUETOOTH);
    lv_obj_set_size(ui.ble_icon, 22, 22);
    lv_obj_set_style_text_align(ui.ble_icon, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_set_style_radius(ui.ble_icon, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_pos(ui.ble_icon, 12, (TOP_H - 22) / 2);
    ui.ble_dot = fill(scr, 40, (TOP_H - 12) / 2, 12, 12, COLOR_TEXT_DIM);
    lv_obj_set_style_radius(ui.ble_dot, LV_RADIUS_CIRCLE, 0);
    ui.clock = label(scr, FONT_M, COLOR_TEXT, "--:--");
    lv_obj_align(ui.clock, LV_ALIGN_TOP_MID, 0, 7);
    ui.eta = label(scr, FONT_M, COLOR_TEXT_DIM, "ETA --:--");
    lv_obj_align(ui.eta, LV_ALIGN_TOP_RIGHT, -16, 7);
    fill(scr, 0, TOP_H, W, 1, COLOR_SURFACE);
}

static void nav_view(lv_obj_t *scr)
{
    ui.nav = box(scr, 0, TOP_H + 1, W, BODY_H);

    lv_obj_t *left = box(ui.nav, 0, 0, LEFT_W, LV_PCT(100));
    ui.arrow = arrow_create(left, 140);
    lv_obj_align(ui.arrow, LV_ALIGN_TOP_MID, 0, 8);

    lv_obj_t *row = box(left, 0, 0, LV_SIZE_CONTENT, LV_SIZE_CONTENT);
    lv_obj_set_flex_flow(row, LV_FLEX_FLOW_ROW);
    lv_obj_set_flex_align(row, LV_FLEX_ALIGN_START, LV_FLEX_ALIGN_END, LV_FLEX_ALIGN_END);
    lv_obj_set_style_pad_column(row, 6, 0);
    lv_obj_align(row, LV_ALIGN_TOP_MID, 0, 156);
    ui.dist = label(row, FONT_XL, COLOR_TEXT, "--");
    ui.dist_unit = label(row, FONT_M, COLOR_TEXT_DIM, "");
    lv_obj_set_style_pad_bottom(ui.dist_unit, 8, 0);

    ui.street = label(left, FONT_M, COLOR_TEXT_DIM, "");
    lv_obj_set_width(ui.street, LEFT_W - 20);
    lv_label_set_long_mode(ui.street, LV_LABEL_LONG_DOT);
    lv_obj_set_style_text_align(ui.street, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_align(ui.street, LV_ALIGN_TOP_MID, 0, 218);

    fill(ui.nav, LEFT_W, 16, 1, BODY_H - 32, COLOR_SURFACE);

    lv_obj_t *right = box(ui.nav, LEFT_W + 1, 0, W - LEFT_W - 1, LV_PCT(100));
    ui.speed = label(right, FONT_XL, COLOR_TEXT, "--");
    lv_obj_align(ui.speed, LV_ALIGN_TOP_MID, 0, 14);
    lv_obj_align(label(right, FONT_S, COLOR_TEXT_DIM, "km/h"), LV_ALIGN_TOP_MID, 0, 68);

    lv_obj_align(label(right, FONT_S, COLOR_TEXT_DIM, "FUEL"), LV_ALIGN_TOP_LEFT, 20, 120);
    ui.fuel_pct = label(right, FONT_M, COLOR_TEXT, "--%");
    lv_obj_align(ui.fuel_pct, LV_ALIGN_TOP_RIGHT, -20, 116);
    ui.fuel_bar = lv_bar_create(right);
    lv_obj_set_size(ui.fuel_bar, W - LEFT_W - 41, 12);
    lv_obj_align(ui.fuel_bar, LV_ALIGN_TOP_MID, 0, 146);
    lv_obj_set_style_bg_color(ui.fuel_bar, lv_color_hex(COLOR_SURFACE), LV_PART_MAIN);
    lv_obj_set_style_bg_opa(ui.fuel_bar, LV_OPA_COVER, LV_PART_MAIN);
    lv_obj_set_style_bg_color(ui.fuel_bar, lv_color_hex(COLOR_ACCENT), LV_PART_INDICATOR);

    lv_obj_align(label(right, FONT_S, COLOR_TEXT_DIM, "BATTERY"), LV_ALIGN_TOP_LEFT, 20, 184);
    ui.batt = label(right, FONT_L, COLOR_TEXT, "--.- V");
    lv_obj_align(ui.batt, LV_ALIGN_TOP_LEFT, 20, 204);
}

static lv_obj_t *gauge(lv_obj_t *parent, int32_t x_ofs, int32_t min, int32_t max,
                       const char *caption, const char *unit, lv_obj_t **value)
{
    lv_obj_t *arc = lv_arc_create(parent);
    lv_obj_set_size(arc, 190, 190);
    lv_obj_align(arc, LV_ALIGN_TOP_MID, x_ofs, 20);
    lv_arc_set_rotation(arc, 135);
    lv_arc_set_bg_angles(arc, 0, 270);
    lv_arc_set_range(arc, min, max);
    lv_arc_set_value(arc, min);
    lv_obj_remove_style(arc, NULL, LV_PART_KNOB);
    lv_obj_remove_flag(arc, LV_OBJ_FLAG_CLICKABLE);
    lv_obj_set_style_arc_width(arc, 14, LV_PART_MAIN);
    lv_obj_set_style_arc_width(arc, 14, LV_PART_INDICATOR);
    lv_obj_set_style_arc_color(arc, lv_color_hex(COLOR_SURFACE), LV_PART_MAIN);
    lv_obj_set_style_arc_color(arc, lv_color_hex(COLOR_ACCENT), LV_PART_INDICATOR);

    *value = label(arc, FONT_XL, COLOR_TEXT, "--");
    lv_obj_align(*value, LV_ALIGN_CENTER, 0, -6);
    lv_obj_align(label(arc, FONT_M, COLOR_TEXT_DIM, unit), LV_ALIGN_CENTER, 0, 34);
    lv_obj_align(label(parent, FONT_M, COLOR_TEXT_DIM, caption), LV_ALIGN_TOP_MID, x_ofs, 214);
    return arc;
}

static void idle_view(lv_obj_t *scr)
{
    ui.idle = box(scr, 0, TOP_H + 1, W, BODY_H);
    ui.fuel_arc = gauge(ui.idle, -120, 0, 100, "FUEL", "%", &ui.fuel_val);
    ui.batt_arc = gauge(ui.idle, 120, 100, 150, "BATTERY", "V", &ui.batt_val);
}

static void clock_tick(lv_timer_t *t)
{
    (void)t;
    char buf[8];
    time_t now = time(NULL);
    struct tm tm;
    strftime(buf, sizeof buf, "%H:%M", localtime_r(&now, &tm));
    lv_label_set_text(ui.clock, buf);
}

void ui_create(void)
{
    lv_display_t *disp = lv_display_get_default();
    lv_display_set_theme(disp, lv_theme_default_init(disp, lv_color_hex(COLOR_ACCENT),
                                                     lv_color_hex(COLOR_AMBER), true, FONT_S));
    lv_obj_t *scr = lv_screen_active();
    lv_obj_remove_flag(scr, LV_OBJ_FLAG_SCROLLABLE);
    lv_obj_set_style_bg_color(scr, lv_color_hex(COLOR_BG), 0);

    top_strip(scr);
    nav_view(scr);
    idle_view(scr);
    ui_set("mode", "idle");
    ui_set("ble", "0");

    clock_tick(lv_timer_create(clock_tick, 1000, NULL));
}

static void set_dist(float m)
{
    if (m >= 10000)
        lv_label_set_text_fmt(ui.dist, "%d", (int)(m / 1000 + 0.5f));
    else if (m >= 1000)
        lv_label_set_text_fmt(ui.dist, "%.1f", m / 1000);
    else
        lv_label_set_text_fmt(ui.dist, "%d", (int)m);
    lv_label_set_text(ui.dist_unit, m >= 1000 ? "km" : "m");
}

static void set_fuel(int pct)
{
    pct = LV_CLAMP(0, pct, 100);
    lv_color_t color = lv_color_hex(pct < FUEL_RED_PCT     ? COLOR_RED
                                    : pct < FUEL_AMBER_PCT ? COLOR_AMBER
                                                           : COLOR_ACCENT);
    lv_bar_set_value(ui.fuel_bar, pct, LV_ANIM_OFF);
    lv_obj_set_style_bg_color(ui.fuel_bar, color, LV_PART_INDICATOR);
    lv_arc_set_value(ui.fuel_arc, pct);
    lv_obj_set_style_arc_color(ui.fuel_arc, color, LV_PART_INDICATOR);
    lv_color_t text = pct < FUEL_AMBER_PCT ? color : lv_color_hex(COLOR_TEXT);
    lv_obj_set_style_text_color(ui.fuel_pct, text, 0);
    lv_obj_set_style_text_color(ui.fuel_val, text, 0);
    lv_label_set_text_fmt(ui.fuel_pct, "%d%%", pct);
    lv_label_set_text_fmt(ui.fuel_val, "%d", pct);
}

static void set_batt(float v)
{
    lv_arc_set_value(ui.batt_arc, (int32_t)(v * 10 + 0.5f));
    lv_label_set_text_fmt(ui.batt, "%.1f V", v);
    lv_label_set_text_fmt(ui.batt_val, "%.1f", v);
}

/* ETA only while mode=nav with a non-empty eta */
static void update_eta(void)
{
    lv_obj_update_flag(ui.eta, LV_OBJ_FLAG_HIDDEN, !(navigating && has_eta));
}

static void set_eta(const char *eta)
{
    has_eta = *eta != '\0';
    lv_label_set_text_fmt(ui.eta, "ETA %s", eta);
    update_eta();
}

static void set_mode(const char *mode)
{
    int idle = !strcmp(mode, "idle");
    lv_obj_update_flag(ui.idle, LV_OBJ_FLAG_HIDDEN, !idle);
    lv_obj_update_flag(ui.nav, LV_OBJ_FLAG_HIDDEN, idle);
    navigating = !strcmp(mode, "nav");
    update_eta();
}

static void set_glow(lv_obj_t *obj, int on)
{
    lv_obj_set_style_shadow_color(obj, lv_color_hex(COLOR_ACCENT), 0);
    lv_obj_set_style_shadow_width(obj, on ? 14 : 0, 0);
    lv_obj_set_style_shadow_spread(obj, on ? 1 : 0, 0);
    lv_obj_set_style_shadow_opa(obj, on ? LV_OPA_60 : LV_OPA_TRANSP, 0);
}

static void set_ble(int connected)
{
    lv_color_t color = lv_color_hex(connected ? COLOR_ACCENT : COLOR_TEXT_DIM);
    lv_obj_set_style_text_color(ui.ble_icon, color, 0);
    lv_obj_set_style_bg_color(ui.ble_dot, color, 0);
    set_glow(ui.ble_icon, connected);
    set_glow(ui.ble_dot, connected);
    if (!connected)
        set_mode("idle");
}

void ui_set(const char *key, const char *value)
{
    if (!strcmp(key, "turn"))
        arrow_set(ui.arrow, value);
    else if (!strcmp(key, "dist"))
        set_dist(strtof(value, NULL));
    else if (!strcmp(key, "street"))
        lv_label_set_text(ui.street, value);
    else if (!strcmp(key, "eta"))
        set_eta(value);
    else if (!strcmp(key, "spd")) {
        float mps = strtof(value, NULL); /* m/s, negative = invalid */
        if (mps < 0)
            lv_label_set_text(ui.speed, "--");
        else
            lv_label_set_text_fmt(ui.speed, "%d", (int)(mps * 3.6f + 0.5f));
    } else if (!strcmp(key, "fuel"))
        set_fuel(atoi(value));
    else if (!strcmp(key, "batt"))
        set_batt(strtof(value, NULL));
    else if (!strcmp(key, "mode"))
        set_mode(value);
    else if (!strcmp(key, "ble"))
        set_ble(atoi(value));
}

void ui_apply(char *msg)
{
    char *save, *eq;
    msg[strcspn(msg, "\r\n")] = '\0';
    for (char *kv = strtok_r(msg, ";", &save); kv; kv = strtok_r(NULL, ";", &save))
        if ((eq = strchr(kv, '='))) {
            *eq = '\0';
            ui_set(kv, eq + 1);
        }
}
