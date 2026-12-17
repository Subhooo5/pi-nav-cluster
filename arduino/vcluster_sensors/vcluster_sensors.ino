// Prints VEHICLE values for pi/bridge at 5 Hz: "batt=12.4;fuel=63\n"
#define MODE 1 // 1 = simulated sweep, 2 = A0 fuel (0-100 %), A1 batt (10.0-15.0 V)

const unsigned long PERIOD_MS = 200;
const float ALPHA = 0.2; // smoothing: higher reacts faster

float fuel, batt;

float readFuel() { return analogRead(A0) * 100.0 / 1023; }
float readBatt() { return 10.0 + analogRead(A1) * 5.0 / 1023; }

void setup() {
  Serial.begin(115200);
#if MODE == 2
  fuel = readFuel();
  batt = readBatt();
#endif
}

void loop() {
  static unsigned long last;
  if (millis() - last < PERIOD_MS) return;
  last += PERIOD_MS;

#if MODE == 1
  static int step;
  step = (step + 1) % 200; // 40 s cycle
  int tri = step < 100 ? step : 200 - step;
  fuel = 100 - tri;
  batt = 10.0 + tri * 0.05;
#else
  fuel += ALPHA * (readFuel() - fuel);
  batt += ALPHA * (readBatt() - batt);
#endif

  Serial.print("batt=");
  Serial.print(batt, 1);
  Serial.print(";fuel=");
  Serial.print((int)(fuel + 0.5));
  Serial.print('\n');
}
