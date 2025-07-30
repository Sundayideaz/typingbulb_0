import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function addGEPeers() {
  console.log('🤝 Adding peer companies for General Electric...');
  
  // Key industrial companies that should be GE's peers
  const industrialPeers = [
    {
      company_name: 'siemens',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'German industrial conglomerate - electrical equipment, automation, digitalization'
    },
    {
      company_name: 'abb',
      sector_name: 'Industrials', 
      sector_category_id: 'industrials',
      description: 'Swiss-Swedish electrical equipment company - power grids, electrification, automation'
    },
    {
      company_name: '3m company',
      sector_name: 'Industrials',
      sector_category_id: 'industrials', 
      description: 'American industrial conglomerate - diversified technology and manufacturing'
    },
    {
      company_name: 'honeywell',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'American industrial conglomerate - aerospace, building technologies, performance materials'
    },
    {
      company_name: 'caterpillar',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'Heavy machinery manufacturer - construction equipment, mining equipment, engines'
    },
    {
      company_name: 'boeing',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'Aerospace and defense company - commercial aircraft, defense systems'
    },
    {
      company_name: 'lockheed martin',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'Aerospace and defense company - defense systems, space technology'
    },
    {
      company_name: 'raytheon technologies',
      sector_name: 'Industrials',
      sector_category_id: 'industrials',
      description: 'Aerospace and defense company - aircraft engines, defense systems'
    }
  ];
  
  try {
    console.log(`\n➕ Adding ${industrialPeers.length} industrial peer companies...`);
    
    for (const peer of industrialPeers) {
      // Check if company already exists
      const { data: existing, error: checkError } = await supabase
        .from('company_sectors')
        .select('*')
        .eq('company_name', peer.company_name)
        .eq('is_active', true);
        
      if (checkError) {
        console.error(`❌ Error checking ${peer.company_name}:`, checkError);
        continue;
      }
      
      if (existing && existing.length > 0) {
        console.log(`⚠️  ${peer.company_name} already exists - skipping`);
        continue;
      }
      
      // Add the company
      const { error: insertError } = await supabase
        .from('company_sectors')
        .insert({
          ...peer,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
        
      if (insertError) {
        console.error(`❌ Error adding ${peer.company_name}:`, insertError);
      } else {
        console.log(`✅ Added ${peer.company_name} to Industrials sector`);
      }
    }
    
    // Verify the additions
    console.log('\n🔍 Verifying Industrial companies in database...');
    const { data: allIndustrials, error: verifyError } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .eq('sector_name', 'Industrials')
      .eq('is_active', true)
      .order('company_name');
      
    if (!verifyError && allIndustrials) {
      console.log(`\n🏭 Total Industrial companies: ${allIndustrials.length}`);
      allIndustrials.forEach((company, index) => {
        console.log(`  ${index + 1}. ${company.company_name}`);
      });
      
      // Calculate peer count for GE
      const gePeers = allIndustrials.filter(c => 
        !c.company_name.toLowerCase().includes('general electric')
      );
      
      console.log(`\n🤝 General Electric now has ${gePeers.length} peer companies!`);
      
      if (gePeers.length > 0) {
        console.log('\n🎯 When you search "General Electric", these peers will be activated:');
        gePeers.slice(0, 5).forEach((peer, index) => {
          console.log(`  ${index + 1}. ${peer.company_name}`);
        });
        if (gePeers.length > 5) {
          console.log(`  ... and ${gePeers.length - 5} more`);
        }
      }
    }
    
    console.log('\n✅ GE peer companies successfully added!');
    
  } catch (error) {
    console.error('❌ Error adding GE peers:', error);
  }
}

addGEPeers().catch(console.error);
