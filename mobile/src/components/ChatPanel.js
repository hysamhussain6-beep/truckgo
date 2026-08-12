import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, View, StyleSheet } from 'react-native';
import api from '../config/api';
import { getSocket } from '../config/socket';
import { useAuth } from '../context/AuthContext';
import { TextField } from './UI';
import { colors, radius, spacing } from '../theme';

export default function ChatPanel({ bookingId, disabled, height = 320 }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api.get(`/bookings/${bookingId}/messages`).then((res) => {
      if (mounted) setMessages(res.data);
    });

    const socket = getSocket();
    socket?.emit('join_booking', bookingId);

    function onNewMessage(msg) {
      if (String(msg.booking_id) === String(bookingId)) {
        setMessages((prev) => [...prev, msg]);
      }
    }
    socket?.on('new_message', onNewMessage);
    return () => {
      mounted = false;
      socket?.off('new_message', onNewMessage);
    };
  }, [bookingId]);

  function send() {
    if (!text.trim()) return;
    const socket = getSocket();
    socket?.emit('send_message', { bookingId, text });
    setText('');
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.box, { height }]}>
        <Text style={styles.title}>Chat</Text>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: spacing(3), gap: spacing(2) }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={styles.empty}>No messages yet — say hello 👋</Text>}
          renderItem={({ item }) => {
            const mine = item.sender_id === user.id;
            return (
              <View style={[styles.bubbleRow, mine && { justifyContent: 'flex-end' }]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  {!mine && <Text style={styles.sender}>{item.sender_name}</Text>}
                  <Text style={mine ? styles.bubbleTextMine : styles.bubbleTextTheirs}>{item.text}</Text>
                </View>
              </View>
            );
          }}
        />
        <View style={styles.inputRow}>
          <TextField
            value={text}
            onChangeText={setText}
            editable={!disabled}
            placeholder={disabled ? 'Chat is closed for this booking' : 'Type a message…'}
            containerStyle={{ flex: 1, marginBottom: 0 }}
            style={{ borderRadius: 999 }}
            returnKeyType="send"
            onSubmitEditing={send}
            blurOnSubmit={false}
          />
          <Pressable onPress={send} disabled={disabled} style={[styles.sendBtn, disabled && { opacity: 0.5 }]}>
            <Text style={styles.sendBtnText}>Send</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.ink100, borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden' },
  title: { fontSize: 13, fontWeight: '700', color: colors.ink800, padding: spacing(3), borderBottomWidth: 1, borderBottomColor: colors.ink50 },
  empty: { textAlign: 'center', color: colors.ink400, fontSize: 13, marginTop: spacing(6) },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: spacing(3), paddingVertical: spacing(2) },
  bubbleMine: { backgroundColor: colors.ink900 },
  bubbleTheirs: { backgroundColor: colors.ink50 },
  sender: { fontSize: 10, fontWeight: '700', color: colors.ink400, textTransform: 'uppercase', marginBottom: 2 },
  bubbleTextMine: { color: colors.white, fontSize: 14 },
  bubbleTextTheirs: { color: colors.ink800, fontSize: 14 },
  inputRow: { flexDirection: 'row', gap: spacing(2), padding: spacing(2.5), borderTopWidth: 1, borderTopColor: colors.ink50, alignItems: 'center' },
  sendBtn: { backgroundColor: colors.brand, paddingHorizontal: spacing(4), paddingVertical: spacing(3), borderRadius: 999 },
  sendBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
