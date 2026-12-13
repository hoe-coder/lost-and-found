import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import HomePage from '../src/app/(tabs)';
import type { ItemReport } from '../src/utils';

const localReport = {
  category: 'Electronics',
  image: '',
  description: 'Reported by a student',
  location: 'Library',
  locationDetail: '',
  postedBy: 'Sam',
  userId: 'user-sam',
};

const mockLocalReports: ItemReport[] = [
  {
    ...localReport,
    id: 'old-found',
    title: 'Local mouse',
    status: 'Found',
    createdAt: '2026-11-23T10:00:00.000Z',
  },
  {
    ...localReport,
    id: 'old-lost',
    title: 'Local laptop charger',
    status: 'Lost',
    createdAt: '2026-11-10T10:00:00.000Z',
  },
  {
    ...localReport,
    id: 'new-found',
    title: 'Local keyboard',
    status: 'Found',
    createdAt: '2026-11-27T10:00:00.000Z',
  },
  {
    ...localReport,
    id: 'new-lost',
    title: 'Local USB cable',
    status: 'Lost',
    createdAt: '2026-11-24T12:15:00.001Z',
  },
];

jest.mock('@react-native-vector-icons/ionicons', () => () => null);
jest.mock('expo-router', () => ({ Link: ({ children }: { children: ReactNode }) => children }));
jest.mock('../src/state/ItemReports', () => ({
  useItemReports: () => ({ reports: mockLocalReports, loadStatus: 'ready' }),
}));

function visibleItems() {
  return screen.getAllByRole('link').map((link) => link.props.accessibilityLabel);
}

test('all feed tabs order matching local reports and seed items by newest first', async () => {
  await render(<HomePage />);
  await fireEvent.press(screen.getByRole('button', { name: 'Item filters' }));
  const categories = within(screen.getByLabelText('Category filter'));
  await fireEvent.press(categories.getByRole('radio', { name: 'Electronics' }));

  expect(visibleItems()).toEqual([
    'View Local USB cable',
    'View Silver USB-C flash drive',
    'View Local laptop charger',
    'View Scientific calculator',
  ]);

  await fireEvent.press(screen.getByRole('radio', { name: 'Found, 3 items' }));
  expect(visibleItems()).toEqual([
    'View Local keyboard',
    'View Black wireless headphones',
    'View Local mouse',
  ]);

  await fireEvent.press(screen.getByRole('radio', { name: 'All, 7 items' }));
  expect(visibleItems()).toEqual([
    'View Local keyboard',
    'View Black wireless headphones',
    'View Local USB cable',
    'View Silver USB-C flash drive',
    'View Local mouse',
    'View Local laptop charger',
    'View Scientific calculator',
  ]);
});
