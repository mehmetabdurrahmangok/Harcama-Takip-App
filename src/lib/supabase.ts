import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://echtfaljxewyqyvoxtyp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjaHRmYWxqeGV3eXF5dm94dHlwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MTM1NTEsImV4cCI6MjA3NjI4OTU1MX0.jF0NClaxziwP5STE8ZcN_ZDGMLogg9hAM622KFnSiZo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});