import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import HomePage from '../src/app/(tabs)';
import NotificationsPage from '../src/app/(tabs)/notifications';
import CreateItemPage from '../src/app/items/create';
import { ItemAction } from '../src/components/ItemAction';
import type { ItemReport } from '../src/utils';

const mockReport: ItemReport = {
  id: 'found-test',
  status: 'Found',
  title: 'Winter gloves',
  createdAt: '2026-12-10T00:00:00.000Z',
  category: 'Clothing',
  image: '',
  description: 'Blue wool pair',
  location: 'Library',
  locationDetail: '',
  postedBy: 'Sam',
  userId: 'user-sam',
};

jest.mock('@react-native-vector-icons/ionicons', () => () => null);
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  useRouter: () => ({}),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../src/state/ItemReports', () => ({
  useItemReports: () => ({ reports: [mockReport], loadStatus: 'ready' }),
}));
jest.mock('../src/state/UserProfile', () => ({
  useUserProfile: () => ({ displayName: 'Sam', loadStatus: 'ready' }),
}));
jest.mock('../src/state/ItemActivity', () => ({
  useReturnMessageActivity: () => ({
    loadStatus: 'ready',
    messages: [
      {
        itemId: mockReport.id,
        message: {
          id: 'return-request',
          body: 'Are these still available?',
          createdAt: mockReport.createdAt,
        },
      },
      {
        itemId: mockReport.id,
        message: { id: 'reply-1', body: 'Yes', createdAt: mockReport.createdAt },
      },
    ],
  }),
}));

test('the feed category filter starts with All checked and selects one category at a time', async () => {
  await render(<HomePage />);
  await fireEvent.press(screen.getByRole('button', { name: 'Item filters' }));

  const group = screen.getByLabelText('Category filter');
  expect(group).toHaveProp('accessibilityRole', 'radiogroup');
  const categories = within(group);
  expect(categories.getAllByRole('radio', { checked: true })).toEqual([
    categories.getByRole('radio', { name: 'All' }),
  ]);

  await fireEvent.press(categories.getByRole('radio', { name: 'Clothing' }));
  expect(categories.getByRole('radio', { name: 'All', checked: false })).toBeOnTheScreen();
  expect(categories.getAllByRole('radio', { checked: true })).toEqual([
    categories.getByRole('radio', { name: 'Clothing' }),
  ]);
});

test('the report form exposes a required category group with no default selection', async () => {
  await render(<CreateItemPage />);

  const group = screen.getByLabelText('Category, required');
  expect(group).toHaveProp('accessibilityRole', 'radiogroup');
  const categories = within(group);
  expect(categories.queryByRole('radio', { checked: true })).toBeNull();

  await fireEvent.press(categories.getByRole('radio', { name: 'Bags' }));
  expect(categories.getByRole('radio', { name: 'Bags', checked: true })).toBeOnTheScreen();
});

test('item actions expose their label and hide the decorative symbol', async () => {
  const onPress = jest.fn();
  await render(<ItemAction label="Add to favorites" symbol="♡" onPress={onPress} />);

  expect(screen.queryByText('♡')).toBeNull();
  expect(screen.getByText('♡', { includeHiddenElements: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Add to favorites' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['Report saved', 'Return request saved', 'Message saved'])(
  'labels the %s notification link with the item and date',
  async (title) => {
    await render(<NotificationsPage />);

    const date = new Date(mockReport.createdAt).toLocaleString();
    const label = `${title} for ${mockReport.title}, ${date}`;
    expect(screen.getByRole('link', { name: label })).toHaveProp('accessibilityLabel', label);
  },
);
