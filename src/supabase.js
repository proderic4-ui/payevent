import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = 'https://tbfvqunnpqrqidbspfuc.supabase.co';
export const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRiZnZxdW5ucHFycWlkYnNwZnVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwNzQwMTAsImV4cCI6MjExMTY1MDAxMH0.wmNf1wBDpizTqqSaXpuBoD5TkjF26_0fYkMhkaOZuKw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
