#ifndef UI_H
#define UI_H

/* 480x320 cluster screen. Keys per docs/contract.md plus `ble` (see README.md). */
void ui_create(void);
void ui_set(const char *key, const char *value);

/* Applies "key=value;key=value" (modified in place). */
void ui_apply(char *msg);

#endif
