import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, Alert, RefreshControl
} from 'react-native';
import { COLORS, CATEGORIES, CATEGORY_ICONS } from '../constants';
import api from '../api';

export default function HomeScreen({ navigation, user, onLogout }) {
  const [conversations, setConversations] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadConversations);
    return unsubscribe;
  }, [navigation]);

  const loadConversations = async () => {
    try {
      const data = await api.getConversations();
      setConversations(data);
    } catch (err) {
      console.error(err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const deleteConversation = (id) => {
    Alert.alert('Supprimer', 'Supprimer cette consultation ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer', style: 'destructive',
        onPress: async () => {
          await api.deleteConversation(id);
          setConversations(prev => prev.filter(c => c.id !== id));
        }
      }
    ]);
  };

  const filtered = conversations.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "À l'instant";
    if (mins < 60) return `Il y a ${mins} min`;
    const hours = Math.floor(diff / 3600000);
    if (hours < 24) return `Il y a ${hours}h`;
    const days = Math.floor(diff / 86400000);
    if (days < 7) return `Il y a ${days}j`;
    return new Date(dateStr).toLocaleDateString('fr-FR');
  };

  const renderHeader = () => (
    <View>
      {/* User Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour,</Text>
          <Text style={styles.userName}>{user?.name} 👋</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </View>

      {/* New Consultation Button */}
      <TouchableOpacity
        style={styles.newChatBtn}
        onPress={() => navigation.navigate('Chat', { conversationId: null })}
      >
        <Text style={styles.newChatIcon}>⚖️</Text>
        <View>
          <Text style={styles.newChatTitle}>Nouvelle consultation</Text>
          <Text style={styles.newChatSub}>Posez votre question juridique</Text>
        </View>
      </TouchableOpacity>

      {/* Categories */}
      <Text style={styles.sectionTitle}>Domaines juridiques</Text>
      <View style={styles.categoriesGrid}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat.key}
            style={styles.categoryCard}
            onPress={() => navigation.navigate('Chat', { conversationId: null, initialPrompt: cat.prompt })}
          >
            <Text style={styles.categoryIcon}>{cat.icon}</Text>
            <Text style={styles.categoryLabel}>{cat.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Conversations Header */}
      {conversations.length > 0 && (
        <View style={styles.convHeader}>
          <Text style={styles.sectionTitle}>Mes consultations</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher..."
            value={search}
            onChangeText={setSearch}
          />
        </View>
      )}
    </View>
  );

  const renderConversation = ({ item }) => (
    <TouchableOpacity
      style={styles.convItem}
      onPress={() => navigation.navigate('Chat', { conversationId: item.id })}
      onLongPress={() => deleteConversation(item.id)}
    >
      <Text style={styles.convIcon}>{CATEGORY_ICONS[item.category] || '💬'}</Text>
      <View style={styles.convInfo}>
        <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.convDate}>{formatDate(item.updated_at)}</Text>
      </View>
      <Text style={styles.convArrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderConversation}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
        ListEmptyComponent={
          conversations.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Aucune consultation pour le moment</Text>
              <Text style={styles.emptySubtext}>Posez votre première question juridique !</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  list: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 14, color: COLORS.textLight },
  userName: { fontSize: 22, fontWeight: '700', color: COLORS.primary },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: COLORS.border },
  logoutText: { fontSize: 13, color: COLORS.textLight, fontWeight: '500' },

  newChatBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: COLORS.primary,
    padding: 18, borderRadius: 16, marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 6,
  },
  newChatIcon: { fontSize: 32 },
  newChatTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  newChatSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginBottom: 12 },

  categoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  categoryCard: {
    width: '31%', backgroundColor: COLORS.card, borderRadius: 12, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  categoryIcon: { fontSize: 24, marginBottom: 6 },
  categoryLabel: { fontSize: 11, fontWeight: '500', color: COLORS.text, textAlign: 'center' },

  convHeader: { marginBottom: 8 },
  searchInput: {
    backgroundColor: COLORS.card, borderRadius: 10, padding: 10, fontSize: 14,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: 8,
  },

  convItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: COLORS.card, padding: 14, borderRadius: 12,
    marginBottom: 8, borderWidth: 1, borderColor: COLORS.border,
  },
  convIcon: { fontSize: 20 },
  convInfo: { flex: 1 },
  convTitle: { fontSize: 14, fontWeight: '500', color: COLORS.text },
  convDate: { fontSize: 11, color: COLORS.textLight, marginTop: 2 },
  convArrow: { fontSize: 20, color: COLORS.textLight },

  emptyContainer: { alignItems: 'center', paddingVertical: 32 },
  emptyText: { fontSize: 15, color: COLORS.textLight, fontWeight: '500' },
  emptySubtext: { fontSize: 13, color: COLORS.textLight, marginTop: 4 },
});
