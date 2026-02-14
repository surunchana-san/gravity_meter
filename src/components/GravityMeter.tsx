'use client';

import { useState, useEffect } from 'react';
import mqtt from 'mqtt';
import { Box, Paper, Typography, Button, Container, LinearProgress, Switch, Slider, FormControlLabel } from '@mui/material';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';

export default function GravityMeter() {
    const [client, setClient] = useState<mqtt.MqttClient | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<string>('Disconnected');
    const [moisture, setMoisture] = useState<number>(100); // 0 (Dry) to 100 (Wet)
    const [isPumping, setIsPumping] = useState<boolean>(false);
    const [debugMode, setDebugMode] = useState<boolean>(false);

    useEffect(() => {
        const host = process.env.NEXT_PUBLIC_MQTT_HOST;
        const port = parseInt(process.env.NEXT_PUBLIC_MQTT_PORT || '8884');
        const username = process.env.NEXT_PUBLIC_MQTT_USERNAME;
        const password = process.env.NEXT_PUBLIC_MQTT_PASSWORD;
        const topicMoisture = 'gravity/moisture';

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
            clientId: `gravity_meter_${Math.random().toString(16).slice(3)}`,
        });

        mqttClient.on('connect', () => {
            console.log('Connected to MQTT Broker');
            setConnectionStatus('Connected');
            mqttClient.subscribe(topicMoisture, (err) => {
                if (!err) {
                    console.log(`Subscribed to ${topicMoisture}`);
                } else {
                    console.error('Subscription error:', err);
                }
            });
        });

        mqttClient.on('message', (topic, message) => {
            if (topic === topicMoisture) {
                const value = parseFloat(message.toString());
                if (!isNaN(value)) {
                    // Ensure value is between 0 and 100
                    const clampedValue = Math.max(0, Math.min(100, value));
                    setMoisture(clampedValue);
                }
            }
        });

        mqttClient.on('error', (err) => {
            console.error('Connection error: ', err);
            setConnectionStatus(`Error: ${err.message}`);
            mqttClient.end();
        });

        setClient(mqttClient);

        return () => {
            if (mqttClient) {
                mqttClient.end();
            }
        };
    }, []);

    const handleWater = () => {
        if (client && client.connected) {
            const topicPump = 'gravity/pump';
            client.publish(topicPump, 'ON');
            console.log(`Published: ON to ${topicPump}`);
            setIsPumping(true);

            // Simulate instant feedback or reset after a while
            setTimeout(() => {
                setIsPumping(false);
            }, 3000); // Reset button state after 3 seconds
        } else {
            console.error('Client not connected');
        }
    };

    // Calculate position: 100% moisture = 0% top (High/Floating)
    // 0% moisture = 80% top (Low/Fallen) - avoiding 100% so it doesn't disappear
    const topPosition = `${(100 - moisture) * 0.8}%`;

    return (
        <Container maxWidth="sm" sx={{ py: 4 }}>
            <Paper elevation={3} sx={{ p: 4, borderRadius: 4, textAlign: 'center', minHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ mb: 2 }}>
                    <Typography variant="h4" fontWeight={700} gutterBottom>
                        Gravity Meter
                    </Typography>
                    <Typography variant="subtitle1" color={connectionStatus === 'Connected' ? 'success.main' : 'error.main'}>
                        Status: {connectionStatus}
                    </Typography>
                </Box>

                <Box sx={{
                    flexGrow: 1,
                    position: 'relative',
                    border: '2px dashed #ccc',
                    borderRadius: 4,
                    my: 2,
                    overflow: 'hidden',
                    bgcolor: '#f0f4f8'
                }}>
                    {/* Gravity Icon */}
                    <Box sx={{
                        position: 'absolute',
                        top: topPosition,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        transition: 'top 1s cubic-bezier(0.4, 0, 0.2, 1)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center'
                    }}>
                        <WaterDropIcon sx={{ fontSize: 60, color: moisture > 50 ? '#2196f3' : '#ff9800' }} />
                        <Typography variant="caption" fontWeight="bold">
                            {moisture.toFixed(1)}%
                        </Typography>
                    </Box>

                    {/* Ground/Dry indication at bottom */}
                    <Box sx={{
                        position: 'absolute',
                        bottom: 0,
                        width: '100%',
                        height: '20%',
                        background: 'linear-gradient(to top, #795548 0%, transparent 100%)',
                        opacity: 0.3
                    }} />
                </Box>

                <Box sx={{ mt: 2 }}>
                    <Typography variant="body1" gutterBottom sx={{ mb: 2 }}>
                        {moisture < 30 ? "It's getting dry! The gravity is pulling down!" : "Moisture levels are good. Floating happily."}
                    </Typography>

                    <Button
                        variant="contained"
                        color="primary"
                        size="large"
                        startIcon={<WaterDropIcon />}
                        onClick={handleWater}
                        disabled={connectionStatus !== 'Connected' || isPumping}
                        sx={{
                            borderRadius: 8,
                            px: 4,
                            py: 1.5,
                            boxShadow: '0 4px 14px 0 rgba(33, 150, 243, 0.39)'
                        }}
                    >
                        {isPumping ? 'Pumping...' : 'RESTORE GRAVITY (WATER)'}
                    </Button>
                </Box>

                <Box sx={{ mt: 4, pt: 2, borderTop: '1px solid #eee' }}>
                    <FormControlLabel
                        control={<Switch checked={debugMode} onChange={(e) => setDebugMode(e.target.checked)} />}
                        label="Debug Mode"
                    />
                    {debugMode && (
                        <Box sx={{ width: '80%', mx: 'auto', mt: 2 }}>
                            <Typography gutterBottom>Manual Moisture Level: {moisture}%</Typography>
                            <Slider
                                value={moisture}
                                onChange={(_, newValue) => setMoisture(newValue as number)}
                                aria-labelledby="moisture-slider"
                                valueLabelDisplay="auto"
                            />
                        </Box>
                    )}
                </Box>
            </Paper>
        </Container>
    );
}
