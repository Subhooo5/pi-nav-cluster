#include <poll.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/un.h>
#include <time.h>
#include <unistd.h>

#include "demo.h"
#include "lcd.h"
#include "lvgl.h"
#include "ui.h"

#define SOCK_PATH "/tmp/cluster.sock"
#define BUF_LINES 40
#define MAX_WAIT_MS 50

static uint32_t now_ms(void)
{
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (uint32_t)(ts.tv_sec * 1000 + ts.tv_nsec / 1000000);
}

static void flush_cb(lv_display_t *disp, const lv_area_t *area, uint8_t *px)
{
    lcd_set_window(area->x1, area->y1, area->x2, area->y2);
    lcd_push_pixels((const uint16_t *)px, lv_area_get_size(area));
    lv_display_flush_ready(disp);
}

static int sock_open(void)
{
    struct sockaddr_un addr = {.sun_family = AF_UNIX, .sun_path = SOCK_PATH};
    int fd = socket(AF_UNIX, SOCK_DGRAM, 0);
    unlink(SOCK_PATH);
    if (fd < 0 || bind(fd, (struct sockaddr *)&addr, sizeof addr) < 0) {
        perror("cluster: " SOCK_PATH);
        return -1;
    }
    chmod(SOCK_PATH, 0666); /* bridge runs as a normal user */
    return fd;
}

int main(int argc, char **argv)
{
    struct lcd_cfg cfg = LCD_CFG_DEFAULT;
    int demo = 0, verbose = 0;
    for (int i = 1; i < argc; i++) {
        if (!strcmp(argv[i], "demo"))
            demo = 1;
        else if (!strcmp(argv[i], "verbose"))
            verbose = 1;
        else if (!lcd_parse_arg(&cfg, argv[i])) {
            fprintf(stderr, "usage: %s [demo] [verbose] [slow=N] [model=9488|9486] [madctl=0xNN]\n", argv[0]);
            return 2;
        }
    }

    int fd = sock_open();
    if (fd < 0 || lcd_init(&cfg))
        return 1;

    lv_init();
    lv_tick_set_cb(now_ms);
    lv_display_t *disp = lv_display_create(lcd_width(), lcd_height());
    static uint16_t buf[480 * BUF_LINES] __attribute__((aligned(64)));
    lv_display_set_buffers(disp, buf, NULL, sizeof buf, LV_DISPLAY_RENDER_MODE_PARTIAL);
    lv_display_set_flush_cb(disp, flush_cb);

    ui_create();
    if (demo)
        demo_start();
    printf("cluster: %dx%d, listening on %s%s\n", lcd_width(), lcd_height(), SOCK_PATH, demo ? ", demo" : "");
    fflush(stdout);

    char msg[256];
    for (;;) {
        uint32_t wait = lv_timer_handler();
        struct pollfd p = {.fd = fd, .events = POLLIN};
        if (poll(&p, 1, wait < MAX_WAIT_MS ? (int)wait : MAX_WAIT_MS) <= 0)
            continue;
        ssize_t n;
        while ((n = recv(fd, msg, sizeof msg - 1, MSG_DONTWAIT)) > 0) {
            msg[n] = '\0';
            if (verbose) {
                printf("rx %s\n", msg);
                fflush(stdout);
            }
            ui_apply(msg);
        }
    }
}
