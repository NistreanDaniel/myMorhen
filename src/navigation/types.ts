import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Stats: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  UtilityDetail: { utilityId: string };
  /**
   * New reading (native sheet). The camera opens only from "Fă poza contorului".
   * `queue` + `total` drive "Citește toate".
   */
  UtilitySettings: { utilityId: string };
  ReadingCapture: {
    utilityId: string;
    queue?: string[];
    total?: number;
  };
  EditReading: { readingId: string };
  LocationPicker: { locationId?: string } | undefined;
  LocationSettings: { locationId: string };
  ManageUtilities: undefined;
  Notifications: undefined;
  AddUtility: undefined;
};

declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
