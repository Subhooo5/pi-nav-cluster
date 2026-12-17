#include "demo.h"

#include <stdio.h>

#include "lvgl.h"
#include "ui.h"

/* Feeds ui_apply() like the socket would: idle gauges, then every turn arrow with a countdown. */
static const char *const turns[] = {
    "none", "straight", "slight_right", "right", "sharp_right", "uturn",
    "sharp_left", "left", "slight_left", "roundabout", "arrive",
};
static const char *const streets[] = {"Main Street", "Park Avenue", "A very long boulevard name that will not fit"};

#define N_TURNS     (int)(sizeof turns / sizeof turns[0])
#define IDLE_TICKS  50 /* 100 ms ticks */
#define STEP_TICKS  30
#define CYCLE       (IDLE_TICKS + N_TURNS * STEP_TICKS)

static int triangle(int x, int period, int amp)
{
    x %= period;
    return (x < period / 2 ? x : period - x) * 2 * amp / period;
}

static void tick(lv_timer_t *t)
{
    (void)t;
    static int n;
    int phase = n % CYCLE, step = phase - IDLE_TICKS;
    int fuel = 100 - phase * 100 / CYCLE;
    float batt = 11.8f + triangle(n, 120, 26) / 10.0f;
    char msg[192];

    if (step < 0)
        snprintf(msg, sizeof msg, "ble=1;mode=idle;fuel=%d;batt=%.1f", fuel, batt);
    else
        snprintf(msg, sizeof msg, "ble=1;mode=nav;turn=%s;dist=%d;street=%s;eta=14:32;spd=%d;fuel=%d;batt=%.1f",
                 turns[step / STEP_TICKS], 1500 - (step % STEP_TICKS) * 50, streets[step / STEP_TICKS % 3],
                 triangle(n, 200, 30), fuel, batt);
    ui_apply(msg);
    n++;
}

void demo_start(void)
{
    lv_timer_create(tick, 100, NULL);
}
