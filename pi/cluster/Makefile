LVGL ?= lvgl
CFLAGS ?= -O2
CPPFLAGS += -I. -I../lcd -I$(LVGL) -DLV_CONF_INCLUDE_SIMPLE -MMD

APP_OBJ := $(patsubst %.c,build/%.o,main.c ui.c arrow.c demo.c) build/lcd.o
LVGL_OBJ := $(patsubst %.c,build/%.o,$(shell find $(LVGL)/src -name '*.c' 2>/dev/null))

cluster: $(LVGL)/lvgl.h $(APP_OBJ) $(LVGL_OBJ)
	$(CC) -o $@ $(APP_OBJ) $(LVGL_OBJ) -lm

$(APP_OBJ): CFLAGS += -Wall -Wextra

build/%.o: %.c
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

build/lcd.o: ../lcd/lcd.c
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

$(LVGL)/lvgl.h:
	@echo "LVGL not found in $(LVGL): run ./setup.sh" && exit 1

clean:
	rm -rf build cluster

.PHONY: clean
-include $(APP_OBJ:.o=.d) $(LVGL_OBJ:.o=.d)
