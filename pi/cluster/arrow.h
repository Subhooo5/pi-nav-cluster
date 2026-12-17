#ifndef ARROW_H
#define ARROW_H

#include "lvgl.h"

/* Square turn-arrow widget drawn from vector paths. */
lv_obj_t *arrow_create(lv_obj_t *parent, int32_t size);

/* turn: contract `turn` value; unknown values draw nothing. */
void arrow_set(lv_obj_t *arrow, const char *turn);

#endif
