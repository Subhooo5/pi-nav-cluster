// Shared test fixtures: ~445 m north, right turn, ~406 m east.
export const START = { latitude: 52.52, longitude: 13.405 };
export const CORNER = { latitude: 52.524, longitude: 13.405 };
export const END = { latitude: 52.524, longitude: 13.411 };

export const osrmResponse = {
  code: 'Ok',
  routes: [
    {
      distance: 851,
      duration: 120,
      geometry: { coordinates: [[13.405, 52.52], [13.405, 52.522], [13.405, 52.524], [13.408, 52.524], [13.411, 52.524]] },
      legs: [
        {
          steps: [
            { distance: 445, duration: 60, name: 'Nordstraße', maneuver: { type: 'depart', location: [13.405, 52.52] } },
            { distance: 406, duration: 60, name: 'Oststraße', maneuver: { type: 'turn', modifier: 'right', location: [13.405, 52.524] } },
            { distance: 0, duration: 0, name: 'Oststraße', maneuver: { type: 'arrive', location: [13.411, 52.524] } },
          ],
        },
      ],
    },
  ],
};

export const jsonResponse = (body: unknown, status = 200) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;
