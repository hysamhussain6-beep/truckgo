import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import CustomerBookingsScreen from '../screens/CustomerBookingsScreen';
import DriverJobsScreen from '../screens/DriverJobsScreen';
import AdminScreen from '../screens/AdminScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

const ICONS = {
  Moves: '📦',
  Jobs: '🚚',
  Admin: '🛠️',
  Profile: '👤',
};

function TabIcon({ name, focused }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{ICONS[name] || '•'}</Text>;
}

export default function MainTabs() {
  const { user } = useAuth();

  const homeScreen =
    user.role === 'driver' ? (
      <Tab.Screen name="Jobs" component={DriverJobsScreen} options={{ tabBarIcon: (p) => <TabIcon name="Jobs" {...p} /> }} />
    ) : user.role === 'admin' ? (
      <Tab.Screen name="Admin" component={AdminScreen} options={{ tabBarIcon: (p) => <TabIcon name="Admin" {...p} /> }} />
    ) : (
      <Tab.Screen name="Moves" component={CustomerBookingsScreen} options={{ tabBarIcon: (p) => <TabIcon name="Moves" {...p} /> }} />
    );

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandDark,
        tabBarInactiveTintColor: colors.ink400,
        tabBarStyle: { borderTopColor: colors.ink100 },
      }}
    >
      {homeScreen}
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: (p) => <TabIcon name="Profile" {...p} /> }} />
    </Tab.Navigator>
  );
}
