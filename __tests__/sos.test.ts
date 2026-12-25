import { alertLocation, alertMessage } from '../functions/src/alerts';
import * as Location from 'expo-location';
import { getSOSLocation } from '../services/location/locationService';

jest.mock('expo-location', () => ({
  Accuracy: { High: 5 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const permissions = Location.getForegroundPermissionsAsync as jest.Mock;
const position = Location.getCurrentPositionAsync as jest.Mock;
afterEach(() => {
  jest.useRealTimers();
  jest.resetAllMocks();
});

test('denied permission produces no GPS and no link in either channel', async () => {
  permissions.mockResolvedValue({ status: 'denied' });
  (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({
    status: 'denied',
  });
  expect(await getSOSLocation()).toBeNull();
  expect(position).not.toHaveBeenCalled();
  const result = alertMessage('Alex', null, 'stale-link', true);
  expect(result.data).toEqual({});
  expect(result.sms).toContain('Location unavailable');
  expect(result.sms).toBe(result.body);
});

test('GPS cannot block dispatch past the deadline', async () => {
  jest.useFakeTimers();
  permissions.mockResolvedValue({ status: 'granted' });
  position.mockReturnValue(new Promise(() => {}));
  const result = getSOSLocation();
  await jest.advanceTimersByTimeAsync(5000);
  expect(await result).toBeNull();
  expect(jest.getTimerCount()).toBe(0);
});

test('real fixes including zeros are valid and bypass reverse geocoding', async () => {
  permissions.mockResolvedValue({ status: 'granted' });
  const point = { latitude: 0, longitude: 0 };
  position.mockResolvedValue({ coords: point, timestamp: Date.now() });
  expect(await getSOSLocation()).toMatchObject(point);
  expect(Location.reverseGeocodeAsync).not.toHaveBeenCalled();
  expect(alertLocation(point)).toBeNull();
  expect(alertLocation({ ...point, locationAvailable: true })).toMatchObject(
    point,
  );
  expect(alertLocation({ latitude: 91, longitude: 0 })).toBeNull();
  expect(
    alertLocation({ latitude: 45, longitude: 1, locationAvailable: false }),
  ).toBeNull();
});

const location = alertLocation({ latitude: 37.12, longitude: -120.12 });
test.each([false, null, undefined, 'true'])(
  'opt-out or missing consent (%s) redacts SMS and push',
  (preference) => {
    const result = alertMessage('Alex', location, 'secret-url', preference);
    expect(result.data).toEqual({});
    expect(result.body).toContain('SOS');
    expect(result.sms).toBe(result.body);
    expect(JSON.stringify(result)).not.toMatch(
      /37\.12|120\.12|secret-url|location/i,
    );
  },
);

test('only an opted-in contact gets coordinates and a link', () => {
  const result = alertMessage('Alex', location, 'test-url', true);
  expect(result.data).toEqual({
    latitude: '37.12',
    longitude: '-120.12',
    shareUrl: 'test-url',
  });
  expect(result.sms).toContain('test-url');
  expect(result.body).toContain('37.12000');
});
