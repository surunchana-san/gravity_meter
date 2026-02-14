'use client';

import { useState, FormEvent } from 'react';
import { Box, TextField, Button, Paper, Typography } from '@mui/material';
import { Send, Delete } from '@mui/icons-material';

// ... imports

interface InputSectionProps {
  onSendMessage?: (message: string) => void;
}

export default function InputSection({ onSendMessage }: InputSectionProps) {
  const [inputValue, setInputValue] = useState('');

  const handleClear = () => {
    setInputValue('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      if (onSendMessage) {
        onSendMessage(inputValue);
      }
      console.log('Submitted:', inputValue);
      setInputValue(''); // Clear input after submit
    }
  };
  // ... rest of component

  return (
    <Paper elevation={0} sx={{ p: 4, borderRadius: 4, border: '1px solid', borderColor: 'divider', background: 'white' }}>
      <Typography variant="h6" gutterBottom sx={{ color: 'text.primary', fontWeight: 600 }}>
        Material Design Input
      </Typography>
      <Box component="form" noValidate autoComplete="off" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <TextField
          label="Your Input"
          variant="outlined"
          fullWidth
          placeholder="Type something..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button type="submit" variant="contained" size="large" endIcon={<Send />} disableElevation>
            Submit
          </Button>
          <Button variant="outlined" size="large" startIcon={<Delete />} color="error" onClick={handleClear}>
            Clear
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}
