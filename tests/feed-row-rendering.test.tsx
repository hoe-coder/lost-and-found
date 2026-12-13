import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import HomePage from '../src/app/(tabs)';
import InboxPage from '../src/app/(tabs)/inbox';
import MyReportsPage from '../src/app/(tabs)/my-reports';
import NotificationsPage from '../src/app/(tabs)/notifications';
import { currentUser } from '../src/state/currentUser';
import type { ItemReport } from '../src/utils';

const firstReport: ItemReport = {
  id: 'local-gloves',
  status: 'Lost',
  title: 'Winter gloves',
  createdAt: '2026-12-10T00:00:00.000Z',
  category: 'Clothing',
  image: '',
  description: 'Blue wool pair',
  location: 'Library',
  locationDetail: '',
  postedBy: 'Sam',
  userId: currentUser.id,
};
const secondReport: ItemReport = { ...firstReport, id: 'local-hat', title: 'Winter hat' };
const firstMessage = { id: 'reply-1', body: 'At the library', createdAt: firstReport.createdAt };
const secondMessage = { id: 'reply-2', body: 'Thank you', createdAt: secondReport.createdAt };
let mockReports: ItemReport[];
let mockReportsStatus: 'ready' | 'error';
let mockThreads: { itemId: string; latest: typeof firstMessage }[];
let mockMessages: { itemId: string; message: typeof firstMessage }[];
const mockLinkRender = jest.fn();
const mockRetryReports = jest.fn();

jest.mock('@react-native-vector-icons/ionicons', () => () => null);
jest.mock('expo-router', () => ({
  Link: ({ children, href }: { children: ReactNode; href: { params: { id: string } } }) => {
    mockLinkRender(href.params.id);
    return children;
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('../src/state/ItemReports', () => ({
  useItemReports: () => ({
    reports: mockReports,
    loadStatus: mockReportsStatus,
    retryLoad: mockRetryReports,
  }),
}));
jest.mock('../src/state/ItemActivity', () => ({
  useInboxThreads: () => ({ threads: mockThreads, loadStatus: 'ready' }),
  useReturnMessageActivity: () => ({ messages: mockMessages, loadStatus: 'ready' }),
}));

beforeEach(() => {
  mockReports = [firstReport, secondReport];
  mockReportsStatus = 'ready';
  mockThreads = [
    { itemId: firstReport.id, latest: firstMessage },
    { itemId: secondReport.id, latest: secondMessage },
  ];
  mockMessages = [{ itemId: firstReport.id, message: firstMessage }];
  mockLinkRender.mockClear();
  mockRetryReports.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('opening feed filters leaves visible item cards untouched', async () => {
  await render(<HomePage />);
  expect(mockLinkRender).toHaveBeenCalledWith(firstReport.id);
  mockLinkRender.mockClear();

  await fireEvent.press(screen.getByRole('button', { name: 'Item filters' }));

  expect(screen.getByLabelText('Category filter')).toBeOnTheScreen();
  expect(mockLinkRender).not.toHaveBeenCalled();
});

test('clearing the search restores matching feed items', async () => {
  await render(<HomePage />);
  await fireEvent.press(screen.getByRole('button', { name: 'Item filters' }));
  const search = screen.getByLabelText('Search items, brands, places…');

  await fireEvent.changeText(search, firstReport.title);
  expect(screen.queryByRole('link', { name: 'View ' + secondReport.title })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
  expect(search).toHaveDisplayValue('');
  expect(screen.getByRole('link', { name: 'View ' + secondReport.title })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
});

test('cards refresh their age label on the next list render after a day passes', async () => {
  const createdAt = Date.parse(firstReport.createdAt);
  const clock = jest.spyOn(Date, 'now').mockReturnValue(createdAt);
  const age = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  await render(<HomePage />);
  expect(screen.getAllByText('Clothing · ' + age.format(0, 'day'))).toHaveLength(2);

  clock.mockReturnValue(createdAt + 86_400_000);
  await fireEvent.press(screen.getByRole('button', { name: 'Item filters' }));

  expect(screen.getAllByText('Clothing · ' + age.format(-1, 'day'))).toHaveLength(2);
});

test('adding a report keeps existing local and seed cards in My Reports memoized', async () => {
  const { rerender } = await render(<MyReportsPage />);
  expect(mockLinkRender).toHaveBeenCalledWith(firstReport.id);
  mockLinkRender.mockClear();

  const added = { ...firstReport, id: 'local-new', title: 'New report' };
  mockReports = [added, ...mockReports];
  await rerender(<MyReportsPage />);

  expect(screen.getByRole('link', { name: 'View New report' })).toBeOnTheScreen();
  expect(mockLinkRender.mock.calls).toEqual([[added.id]]);
});

test('Inbox rerenders only the conversation with a changed preview', async () => {
  const { rerender } = await render(<InboxPage />);
  expect(mockLinkRender).toHaveBeenCalledWith(firstReport.id);
  mockLinkRender.mockClear();

  mockThreads = [
    { itemId: firstReport.id, latest: { ...firstMessage, body: 'Meet by the door' } },
    { itemId: secondReport.id, latest: { ...secondMessage } },
  ];
  await rerender(<InboxPage />);

  expect(screen.getByText('Meet by the door')).toBeOnTheScreen();
  expect(mockLinkRender.mock.calls).toEqual([[firstReport.id]]);
});

test('Inbox keeps saved conversations available when reports fail to load', async () => {
  mockReports = [];
  mockReportsStatus = 'error';
  const { rerender } = await render(<InboxPage />);

  expect(screen.getByRole('alert')).toHaveTextContent('Could not load saved reports.');
  expect(screen.getAllByRole('link', { name: 'Open conversation about Item conversation' })).toHaveLength(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Retry loading saved reports' }));
  expect(mockRetryReports).toHaveBeenCalledTimes(1);

  mockReports = [firstReport, secondReport];
  mockReportsStatus = 'ready';
  await rerender(<InboxPage />);
  expect(screen.getByRole('link', { name: 'Open conversation about ' + firstReport.title })).toBeOnTheScreen();
  expect(screen.queryByRole('alert')).toBeNull();
});

test('Notifications rerenders only the row whose item title changed', async () => {
  const { rerender } = await render(<NotificationsPage />);
  expect(mockLinkRender).toHaveBeenCalledWith(firstReport.id);
  mockLinkRender.mockClear();

  mockReports = [{ ...firstReport }, { ...secondReport, title: 'Blue winter hat' }];
  await rerender(<NotificationsPage />);

  expect(screen.getByRole('link', { name: /^Report saved for Blue winter hat/ })).toBeOnTheScreen();
  expect(mockLinkRender.mock.calls).toEqual([[secondReport.id]]);
});
