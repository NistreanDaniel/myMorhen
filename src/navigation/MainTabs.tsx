import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Platform } from 'react-native';

import type { MainTabParamList } from '@/navigation/types';
import { tabRootHeaderOptions } from '@/navigation/screenOptions';
import { HomeScreen } from '@/screens/HomeScreen';
import { SettingsScreen } from '@/screens/SettingsScreen';
import { StatsScreen } from '@/screens/StatsScreen';
import { useTheme } from '@/theme';

const HomeStack = createNativeStackNavigator();
const StatsStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();

function HomeTab() {
  const { colors } = useTheme();
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen
        name="HomeRoot"
        component={HomeScreen}
        options={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
      />
    </HomeStack.Navigator>
  );
}

function StatsTab() {
  const { colors } = useTheme();
  return (
    <StatsStack.Navigator>
      <StatsStack.Screen
        name="StatsHome"
        component={StatsScreen}
        options={tabRootHeaderOptions(colors, 'Analiză')}
      />
    </StatsStack.Navigator>
  );
}

function SettingsTab() {
  const { colors } = useTheme();
  return (
    <SettingsStack.Navigator>
      <SettingsStack.Screen
        name="SettingsHome"
        component={SettingsScreen}
        options={tabRootHeaderOptions(colors, 'Setări')}
      />
    </SettingsStack.Navigator>
  );
}

const NativeTab = createNativeBottomTabNavigator<MainTabParamList>();

function IosTabs() {
  const { colors } = useTheme();

  return (
    <NativeTab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        lazy: true,
      }}
    >
      <NativeTab.Screen
        name="Home"
        component={HomeTab}
        options={{
          title: 'Acasă',
          tabBarIcon: ({ focused }) => ({
            type: 'sfSymbol',
            name: focused ? 'house.fill' : 'house',
          }),
        }}
      />
      <NativeTab.Screen
        name="Stats"
        component={StatsTab}
        options={{
          title: 'Analiză',
          tabBarIcon: ({ focused }) => ({
            type: 'sfSymbol',
            name: focused ? 'chart.bar.fill' : 'chart.bar',
          }),
        }}
      />
      <NativeTab.Screen
        name="Settings"
        component={SettingsTab}
        options={{
          title: 'Setări',
          tabBarIcon: ({ focused }) => ({
            type: 'sfSymbol',
            name: focused ? 'gearshape.fill' : 'gearshape',
          }),
        }}
      />
    </NativeTab.Navigator>
  );
}

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconName = keyof typeof Ionicons.glyphMap;

function AndroidTabs() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<keyof MainTabParamList, TabIconName> = {
            Home: 'home-outline',
            Stats: 'bar-chart-outline',
            Settings: 'settings-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeTab} options={{ title: 'Acasă' }} />
      <Tab.Screen name="Stats" component={StatsTab} options={{ title: 'Analiză' }} />
      <Tab.Screen name="Settings" component={SettingsTab} options={{ title: 'Setări' }} />
    </Tab.Navigator>
  );
}

export function MainTabs() {
  if (Platform.OS === 'ios') {
    return <IosTabs />;
  }
  return <AndroidTabs />;
}
