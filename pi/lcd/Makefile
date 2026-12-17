CFLAGS ?= -O2 -Wall -Wextra

lcd_test: lcd_test.c lcd.c lcd.h
	$(CC) $(CFLAGS) -o $@ lcd_test.c lcd.c

clean:
	rm -f lcd_test

.PHONY: clean
