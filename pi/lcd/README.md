# lcd

Bit-banged 8-bit parallel driver for 3.5" ILI9488 / ILI9486 on a Pi 4 via `/dev/gpiomem` (user needs the `gpio` group).

| Signal | GPIO |
|---|---|
| D0..D7 | 4..11 |
| WR | 12 |
| RS (D/C) | 13 |
| CS | 16 |
| RST | 17 |
| RD | tied high |

SPI must stay disabled (GPIO7–11 are data lines).

## Test

```sh
make -C pi/lcd
pi/lcd/lcd_test                          # defaults: slow=1 model=9488 madctl=0x28
pi/lcd/lcd_test madctl=0x48              # portrait, known good
pi/lcd/lcd_test model=9486 slow=3
```

Expect red/green/blue/white bars over their names, yellow text, and a yellow square at the top-left.

- Bars don't match their labels: toggle the BGR bit (`0x08`) in `madctl`.
- Yellow square not top-left: landscape is `0x28`, upside down `0xE8`.
- Noise, shifted or missing pixels: raise `slow` (each step adds a bus read per WR edge).

## API (`lcd.h`)

`lcd_init`, `lcd_set_window` (inclusive), `lcd_push_pixels` (RGB565, sent high byte first), `lcd_fill_rect`.
