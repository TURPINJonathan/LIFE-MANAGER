import { SportStrengthPage } from '@sport';
import { appTitle } from '@constants';

export function meta() {
  return [{ title: appTitle('Musculation', 'Sport') }];
}

export default function SportStrengthRoute() {
  return <SportStrengthPage />;
}
