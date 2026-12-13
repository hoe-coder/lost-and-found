import { expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ItemDateRangeFilter } from '../src/components/ItemDateRangeFilter';

const appliedRange = { fromDate: '2026-12-01', toDate: '2026-12-15' };

test('preserves local edits when the parent rerenders with the same applied dates', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(
    <ItemDateRangeFilter value={appliedRange} onChange={onChange} />,
  );
  expect(
    screen.getByText('Filters use UTC calendar days. Item details show your local time.'),
  ).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('From date'), ' 2026-12-02 ');
  await rerender(<ItemDateRangeFilter value={{ ...appliedRange }} onChange={onChange} />);

  expect(screen.getByLabelText('From date')).toHaveDisplayValue(' 2026-12-02 ');
  expect(onChange).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Apply dates' }));
  expect(onChange).toHaveBeenCalledWith({ fromDate: '2026-12-02', toDate: '2026-12-15' });
});

test('resets the draft and validation error when the parent changes or clears the range', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(
    <ItemDateRangeFilter value={appliedRange} onChange={onChange} />,
  );

  await fireEvent.changeText(screen.getByLabelText('From date'), 'invalid');
  await fireEvent.press(screen.getByRole('button', { name: 'Apply dates' }));
  expect(screen.getByRole('alert')).toBeOnTheScreen();

  const nextRange = { ...appliedRange, toDate: '2026-12-20' };
  await rerender(<ItemDateRangeFilter value={nextRange} onChange={onChange} />);
  expect(screen.getByLabelText('From date')).toHaveDisplayValue(nextRange.fromDate);
  expect(screen.getByLabelText('To date')).toHaveDisplayValue(nextRange.toDate);
  expect(screen.queryByRole('alert')).toBeNull();

  await fireEvent.changeText(screen.getByLabelText('To date'), '2026-12-');
  await rerender(<ItemDateRangeFilter value={{}} onChange={onChange} />);
  expect(screen.getByLabelText('From date')).toHaveDisplayValue('');
  expect(screen.getByLabelText('To date')).toHaveDisplayValue('');
  expect(onChange).not.toHaveBeenCalled();
});
