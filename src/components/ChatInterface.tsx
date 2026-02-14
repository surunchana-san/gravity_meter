'use client';

import { useState, useEffect } from 'react';
import mqtt from 'mqtt';
import { Box, Paper, Typography, List, ListItem, ListItemText, Chip } from '@mui/material';
import InputSection from './InputSection';

type Message = {
    id: string;
    topic: string;
    payload: string;
    timestamp: Date;
};

export default function ChatInterface() {
    const [client, setClient] = useState<mqtt.MqttClient | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [connectionStatus, setConnectionStatus] = useState<string>('Disconnected');

    useEffect(() => {
        const host = process.env.NEXT_PUBLIC_MQTT_HOST;
        const port = parseInt(process.env.NEXT_PUBLIC_MQTT_PORT || '8884');
        const username = process.env.NEXT_PUBLIC_MQTT_USERNAME;
        const password = process.env.NEXT_PUBLIC_MQTT_PASSWORD;
        const topic = process.env.NEXT_PUBLIC_MQTT_TOPIC || 'test/topic';

        if (!host) {
            setConnectionStatus('Missing Configuration');
            return;
        }

        const connectUrl = `wss://${host}:${port}/mqtt`;

        console.log(`Connecting to ${connectUrl}`);
        setConnectionStatus('Connecting...');

        const mqttClient = mqtt.connect(connectUrl, {
            username,
            password,
            clientId: `nextjs_${Math.random().toString(16).slice(3)}`,
        });

        mqttClient.on('connect', () => {
            console.log('Connected to HiveMQ Cloud');
            setConnectionStatus('Connected');
            mqttClient.subscribe(topic, (err) => {
                if (!err) {
                    console.log(`Subscribed to ${topic}`);
                } else {
                    console.error('Subscription error:', err);
                }
            });
        });

        mqttClient.on('message', (receivedTopic, message) => {
            const payload = message.toString();
            console.log(`Received: ${payload} on ${receivedTopic}`);
            setMessages((prev) => [
                ...prev,
                {
                    id: Math.random().toString(36).substr(2, 9),
                    topic: receivedTopic,
                    payload,
                    timestamp: new Date(),
                },
            ]);
        });

        mqttClient.on('error', (err) => {
            console.error('Connection error: ', err);
            setConnectionStatus(`Error: ${err.message}`);
            mqttClient.end();
        })

        setClient(mqttClient);

        return () => {
            if (mqttClient) {
                mqttClient.end();
            }
        };
    }, []);

    const handleSendMessage = (message: string) => {
        if (client && client.connected) {
            const topic = process.env.NEXT_PUBLIC_MQTT_TOPIC || 'test/topic';
            client.publish(topic, message);
            console.log(`Published: ${message}`);
        } else {
            console.error('Client not connected');
        }
    };

    return (
        <Box sx={{ width: '100%', maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Paper elevation={0} sx={{ p: 2, borderRadius: 4, bgcolor: 'grey.50' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={600}>
                        Live Chat
                    </Typography>
                    <Chip
                        label={connectionStatus}
                        color={connectionStatus === 'Connected' ? 'success' : 'default'}
                        size="small"
                    />
                </Box>

                <List sx={{ height: 300, overflow: 'auto', bgcolor: 'white', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                    {messages.length === 0 && (
                        <ListItem>
                            <ListItemText secondary="No messages yet..." sx={{ textAlign: 'center' }} />
                        </ListItem>
                    )}
                    {messages.map((msg) => (
                        <ListItem key={msg.id} divider>
                            <ListItemText
                                primary={msg.payload}
                                secondary={msg.timestamp.toLocaleTimeString()}
                                primaryTypographyProps={{ fontWeight: 500 }}
                            />
                        </ListItem>
                    ))}
                </List>
            </Paper>

            <InputSection onSendMessage={handleSendMessage} />
        </Box>
    );
}
