import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';

interface Message {
  id: string;
  sender: 'user' | 'copilot';
  text: string;
  prefill?: {
    title: string;
    description: string;
    category: string;
  };
}

export default function CopilotChatScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'copilot',
      text: 'Hello! I am your AI Civic Copilot. Tell me about any infrastructure damage, water hazards, or electricity failures you notice around town, and I will draft a precise dispatch report for you.',
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: inputText,
    };

    setMessages(prev => [...prev, userMsg]);
    const query = inputText;
    setInputText('');
    setIsTyping(true);

    // Simulate AI parsing client-side
    setTimeout(() => {
      let replyText = "I've analyzed your description. I can draft a formal report for you to submit to city public works.";
      let prefillData = {
        title: 'Municipal Issue',
        description: query,
        category: 'General Municipal',
      };

      const lower = query.toLowerCase();
      if (lower.includes('streetlight') || lower.includes('bulb') || lower.includes('lamp') || lower.includes('light')) {
        replyText = "I detected a Streetlight / Electrical Failure. I have drafted a report for our Electricity division to replace the bulb.";
        prefillData = {
          title: 'Flickering / Broken Streetlight',
          description: `Discovered an offline streetlight bulb creating darkness and safety concerns. Location detail: ${query}`,
          category: 'Electricity & Lights',
        };
      } else if (lower.includes('pothole') || lower.includes('asphalt') || lower.includes('cracks') || lower.includes('pavement')) {
        replyText = "I detected a Pavement / Road Hazard. I have drafted an emergency pothole patching ticket for the Street Maintenance department.";
        prefillData = {
          title: 'Deep Street Pothole Repair',
          description: `Discovered street surface asphalt erosion/pothole posing risks to vehicle tires. Description: ${query}`,
          category: 'Roads & Pavements',
        };
      } else if (lower.includes('leak') || lower.includes('water') || lower.includes('flooding') || lower.includes('pipe') || lower.includes('drain')) {
        replyText = "I detected a Water Utility issue. I have formulated an inspection ticket for the Public Water & Utilities crew.";
        prefillData = {
          title: 'Water Leakage / Pipe Flow Failure',
          description: `Identified active water pooling or pipe leaks potentially causing hazard/wastage. Detail: ${query}`,
          category: 'Water & Utilities',
        };
      } else if (lower.includes('trash') || lower.includes('garbage') || lower.includes('dumped') || lower.includes('sanitation')) {
        replyText = "I detected an illegal dumping or waste collection failure. I've formulated a sanitation sweep dispatch order.";
        prefillData = {
          title: 'Illegal Waste / Garbage Dumping Cleanup',
          description: `Accumulated waste, trash, or uncollected garbage requiring immediate sanitation truck clearance. Detail: ${query}`,
          category: 'Sanitation & Waste',
        };
      }

      const copilotMsg: Message = {
        id: `copilot_${Date.now()}`,
        sender: 'copilot',
        text: replyText + ' Tap below to automatically geocode, attach a photo, and file this report with one touch!',
        prefill: prefillData,
      };

      setMessages(prev => [...prev, copilotMsg]);
      setIsTyping(false);
    }, 1200);
  };

  const handleApplyPrefill = (prefill: any) => {
    // Navigate to report tab and pass fields via routing params (simulated state hook or router pushing)
    router.push({
      pathname: '/(tabs)/report',
      params: {
        prefilledTitle: prefill.title,
        prefilledDesc: prefill.description,
        prefilledCategory: prefill.category,
      }
    });
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Civic Copilot Chat</Text>
        <Text style={styles.subtitle}>Chat naturally to file structured public works reports</Text>
      </View>

      <ScrollView style={styles.chatFeed} contentContainerStyle={styles.chatScrollContent}>
        {messages.map((msg) => (
          <View key={msg.id} style={[styles.bubbleWrapper, msg.sender === 'user' ? styles.bubbleUserWrapper : styles.bubbleCopilotWrapper]}>
            {msg.sender === 'copilot' && <Text style={styles.copilotAvatar}>🤖</Text>}
            <View style={[styles.bubble, msg.sender === 'user' ? styles.bubbleUser : styles.bubbleCopilot]}>
              <Text style={[styles.bubbleText, msg.sender === 'user' ? styles.bubbleUserText : styles.bubbleCopilotText]}>
                {msg.text}
              </Text>

              {msg.prefill && (
                <View style={styles.prefillTicket}>
                  <Text style={styles.ticketLabel}>Draft Ticket Preview</Text>
                  <Text style={styles.ticketTitle}>🏷️ {msg.prefill.title}</Text>
                  <Text style={styles.ticketCat}>📂 Category: {msg.prefill.category}</Text>
                  <TouchableOpacity 
                    style={styles.ticketActionBtn}
                    onPress={() => handleApplyPrefill(msg.prefill)}
                  >
                    <Text style={styles.ticketActionText}>Pre-fill Report & Take Photo 🚀</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        ))}

        {isTyping && (
          <View style={[styles.bubbleWrapper, styles.bubbleCopilotWrapper]}>
            <Text style={styles.copilotAvatar}>🤖</Text>
            <View style={[styles.bubble, styles.bubbleCopilot, styles.typingBubble]}>
              <ActivityIndicator size="small" color="#059669" />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Recommended prompts row */}
      <View style={styles.promptHelperRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity 
            style={styles.helperChip}
            onPress={() => setInputText('Streetlight flickering on 5th street.')}
          >
            <Text style={styles.helperChipText}>💡 Streetlight issue</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.helperChip}
            onPress={() => setInputText('Pothole damaging cars near the park.')}
          >
            <Text style={styles.helperChipText}>🚗 Deep Pothole</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.helperChip}
            onPress={() => setInputText('Water pooling out from manhole.')}
          >
            <Text style={styles.helperChipText}>💧 Water pipe burst</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Chat entry panel */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.inputField}
          placeholder="Speak or type issue here..."
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={handleSend}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={handleSend}>
          <Text style={styles.sendBtnText}>Send</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    fontWeight: '500',
  },
  chatFeed: {
    flex: 1,
  },
  chatScrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  bubbleWrapper: {
    flexDirection: 'row',
    marginVertical: 6,
    maxWidth: '85%',
  },
  bubbleUserWrapper: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  bubbleCopilotWrapper: {
    alignSelf: 'flex-start',
    justifyContent: 'flex-start',
  },
  copilotAvatar: {
    fontSize: 18,
    marginRight: 8,
    marginTop: 4,
  },
  bubble: {
    borderRadius: 16,
    padding: 12,
  },
  bubbleUser: {
    backgroundColor: '#059669',
    borderBottomRightRadius: 4,
  },
  bubbleCopilot: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  bubbleUserText: {
    color: '#ffffff',
  },
  bubbleCopilotText: {
    color: '#1f2937',
  },
  typingBubble: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  prefillTicket: {
    marginTop: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  ticketLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    textTransform: 'uppercase',
  },
  ticketTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 4,
  },
  ticketCat: {
    fontSize: 10,
    color: '#475569',
    fontWeight: '500',
    marginTop: 2,
  },
  ticketActionBtn: {
    backgroundColor: '#10b981',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  ticketActionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  promptHelperRow: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  helperChip: {
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  helperChipText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    padding: 12,
    alignItems: 'center',
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  inputField: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
    marginRight: 8,
  },
  sendBtn: {
    backgroundColor: '#059669',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  sendBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
