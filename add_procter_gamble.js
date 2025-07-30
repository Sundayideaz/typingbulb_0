// Script to add Procter & Gamble to the database
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function addProcterGamble() {
  console.log('Adding Procter & Gamble to database...');
  
  try {
    // Add to company_sectors table
    const { data: sectorData, error: sectorError } = await supabase
      .from('company_sectors')
      .insert([
        {
          company_name: 'procter & gamble',
          sector_name: 'Consumer Goods'
        }
      ])
      .select();
    
    if (sectorError) {
      console.error('Error adding to company_sectors:', sectorError);
    } else {
      console.log('✅ Added to company_sectors:', sectorData);
    }
    
    // Add to ticker_mappings table
    const { data: tickerData, error: tickerError } = await supabase
      .from('ticker_mappings')
      .insert([
        {
          ticker: 'PG',
          company_name: 'procter & gamble'
        }
      ])
      .select();
    
    if (tickerError) {
      console.error('Error adding to ticker_mappings:', tickerError);
    } else {
      console.log('✅ Added to ticker_mappings:', tickerData);
    }
    
    console.log('✅ Procter & Gamble successfully added to database!');
    
  } catch (error) {
    console.error('Error adding Procter & Gamble:', error);
  }
}

addProcterGamble();
