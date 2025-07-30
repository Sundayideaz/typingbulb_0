// Script to fix connection categories to include "Oncology Drugs"
// Run this in the browser console when the app is loaded

async function fixConnectionCategories() {
  console.log('🔧 Fixing connection categories...\n');
  
  // Import the supabase client (adjust path as needed)
  const { supabase } = await import('./src/utils/supabase.js');
  
  try {
    // First, let's see the current connections
    console.log('📋 Current connections:');
    const { data: connections, error: fetchError } = await supabase
      .from('project_connections')
      .select('*')
      .eq('project_id', 'ec5fd17b-2944-4e5d-be96-e042eea1a387'); // Your project ID
    
    if (fetchError) {
      console.error('❌ Error fetching connections:', fetchError);
      return;
    }
    
    console.log(`Found ${connections?.length || 0} connections`);
    connections?.forEach((conn, index) => {
      console.log(`${index + 1}. ID: ${conn.id}`);
      console.log(`   From: ${conn.from_node_id} → To: ${conn.to_node_id}`);
      console.log(`   Weight: ${conn.weight}`);
      console.log(`   Categories: ${JSON.stringify(conn.activates_on_categories || [])}`);
      console.log('');
    });
    
    // Find Subject → Company and Subject → Sectors connections
    const subjectToCompanyConn = connections?.find(c => 
      c.from_node_id === '1752716886516' && c.to_node_id === '1752749594799'
    );
    
    const subjectToSectorsConn = connections?.find(c => 
      c.from_node_id === '1752716886516' && c.to_node_id === '1752749624884'
    );
    
    console.log('🎯 Target connections:');
    console.log('Subject → Company:', subjectToCompanyConn?.id);
    console.log('Subject → Sectors:', subjectToSectorsConn?.id);
    
    // The "Oncology Drugs" category ID
    const oncologyDrugsCategory = '0c0840a2-f348-4c55-9bf2-facc2410106e';
    
    // Update Subject → Company connection
    if (subjectToCompanyConn) {
      const currentCategories = subjectToCompanyConn.activates_on_categories || [];
      if (!currentCategories.includes(oncologyDrugsCategory)) {
        const updatedCategories = [...currentCategories, oncologyDrugsCategory];
        
        const { error: updateError1 } = await supabase
          .from('project_connections')
          .update({ activates_on_categories: updatedCategories })
          .eq('id', subjectToCompanyConn.id);
        
        if (updateError1) {
          console.error('❌ Error updating Subject → Company connection:', updateError1);
        } else {
          console.log('✅ Updated Subject → Company connection categories');
        }
      } else {
        console.log('ℹ️ Subject → Company connection already has Oncology Drugs category');
      }
    }
    
    // Update Subject → Sectors connection
    if (subjectToSectorsConn) {
      const currentCategories = subjectToSectorsConn.activates_on_categories || [];
      if (!currentCategories.includes(oncologyDrugsCategory)) {
        const updatedCategories = [...currentCategories, oncologyDrugsCategory];
        
        const { error: updateError2 } = await supabase
          .from('project_connections')
          .update({ activates_on_categories: updatedCategories })
          .eq('id', subjectToSectorsConn.id);
        
        if (updateError2) {
          console.error('❌ Error updating Subject → Sectors connection:', updateError2);
        } else {
          console.log('✅ Updated Subject → Sectors connection categories');
        }
      } else {
        console.log('ℹ️ Subject → Sectors connection already has Oncology Drugs category');
      }
    }
    
    console.log('\n🎉 Connection categories update complete!');
    console.log('Please refresh the page to see the changes.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the fix
fixConnectionCategories();
