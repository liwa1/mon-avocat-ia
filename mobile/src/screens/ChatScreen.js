import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native';
import { COLORS } from '../constants';
import api from '../api';

export default function ChatScreen({ route }) {
  const { conversationId: initialConvId, initialPrompt } = route.params || {};
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(initialPrompt || '');
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState(initialConvId);
  const flatListRef = useRef();

  useEffect(() => {
    if (initialConvId) {
      loadConversation(initialConvId);
    }
  }, [initialConvId]);

  const loadConversation = async (id) => {
    try {
      const data = await api.getConversation(id);
      setMessages(data.messages || []);
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setLoading(true);

    // Add user message locally
    const userMsg = { id: Date.now().toString(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await api.sendMessage(text, convId);
      setConvId(res.conversationId);
      setMessages(prev => [...prev, res.message]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: 'error-' + Date.now(),
        role: 'assistant',
        content: `❌ ${err.message}`
      }]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgRow, isUser && styles.msgRowUser]}>
        <View style={[styles.avatar, isUser ? styles.avatarUser : styles.avatarAssistant]}>
          <Text style={styles.avatarText}>{isUser ? '👤' : '⚖️'}</Text>
        </View>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
          <Text style={styles.roleName}>{isUser ? 'Vous' : 'Mon Avocat IA'}</Text>
          <Text style={[styles.msgText, isUser && styles.msgTextUser]}>{item.content}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {messages.length === 0 && !loading ? (
        <View style={styles.emptyChat}>
          <Text style={styles.emptyChatIcon}>⚖️</Text>
          <Text style={styles.emptyChatTitle}>Nouvelle consultation</Text>
          <Text style={styles.emptyChatSub}>
            Décrivez votre problème juridique en détail pour obtenir une réponse précise.
          </Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            loading ? (
              <View style={[styles.msgRow]}>
                <View style={[styles.avatar, styles.avatarAssistant]}>
                  <Text style={styles.avatarText}>⚖️</Text>
                </View>
                <View style={[styles.bubble, styles.bubbleAssistant]}>
                  <Text style={styles.roleName}>Mon Avocat IA</Text>
                  <View style={styles.typingRow}>
                    <ActivityIndicator size="small" color={COLORS.primaryLight} />
                    <Text style={styles.typingText}>Analyse en cours...</Text>
                  </View>
                </View>
              </View>
            ) : null
          }
        />
      )}

      <View style={styles.inputArea}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Décrivez votre problème juridique..."
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!input.trim() || loading}
          >
            <Text style={styles.sendIcon}>➤</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.disclaimer}>
          ⚖️ Informations à titre indicatif. Ne remplace pas un avis juridique professionnel.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },

  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyChatIcon: { fontSize: 48, marginBottom: 16 },
  emptyChatTitle: { fontSize: 20, fontWeight: '600', color: COLORS.primary, marginBottom: 8 },
  emptyChatSub: { fontSize: 14, color: COLORS.textLight, textAlign: 'center', lineHeight: 20 },

  messagesList: { padding: 16 },

  msgRow: { flexDirection: 'row', marginBottom: 16, gap: 10 },
  msgRowUser: {},

  avatar: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatarUser: { backgroundColor: COLORS.primaryLight },
  avatarAssistant: { backgroundColor: COLORS.primary },
  avatarText: { fontSize: 16 },

  bubble: { flex: 1, padding: 14, borderRadius: 14 },
  bubbleUser: { backgroundColor: COLORS.userMsg, borderWidth: 1, borderColor: '#bee3f8' },
  bubbleAssistant: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },

  roleName: { fontSize: 11, fontWeight: '600', color: COLORS.textLight, marginBottom: 4 },
  msgText: { fontSize: 15, lineHeight: 22, color: COLORS.text },
  msgTextUser: {},

  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 13, color: COLORS.textLight, fontStyle: 'italic' },

  inputArea: { padding: 12, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: '#fff' },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 8,
    backgroundColor: COLORS.bg, borderRadius: 14, borderWidth: 2,
    borderColor: COLORS.border, paddingHorizontal: 8, paddingVertical: 4,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 8, maxHeight: 120, lineHeight: 20 },
  sendBtn: {
    width: 38, height: 38, borderRadius: 10, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendIcon: { fontSize: 18, color: '#fff' },

  disclaimer: { textAlign: 'center', fontSize: 10, color: COLORS.textLight, marginTop: 6 },
});
