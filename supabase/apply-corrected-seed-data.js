#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Read environment variables from .env.local
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

// Initialize Supabase client with service role
const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function applyCorrectedSeedData() {
  console.log('🚀 Applying corrected seed data to remote database...')
  
  try {
    // Step 1: Clear existing tasks to prevent conflicts
    console.log('🧹 Clearing existing tasks...')
    const { error: clearError } = await supabase
      .from('tasks')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all except impossible UUID
    
    if (clearError) {
      console.error('❌ Error clearing tasks:', clearError)
      throw clearError
    }
    
    console.log('✅ Existing tasks cleared successfully')
    
    // Step 2: Read and execute the corrected seed data
    const seedFilePath = path.join(__dirname, 'migrations', 'PRODUCTION_READY', 'CORRECTED_production_seed_data.sql')
    
    if (!fs.existsSync(seedFilePath)) {
      console.error('❌ Seed file not found:', seedFilePath)
      process.exit(1)
    }
    
    const seedData = fs.readFileSync(seedFilePath, 'utf8')
    console.log('📖 Reading corrected seed data file...')
    
    // Split SQL into executable statements (rough approach)
    const statements = seedData
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && !stmt.startsWith('--') && !stmt.startsWith('/*'))
      .filter(stmt => stmt.toUpperCase().includes('INSERT INTO'))
    
    console.log(`📝 Found ${statements.length} INSERT statements to execute`)
    
    // Step 3: Execute INSERT statements for the main data
    let successCount = 0
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      console.log(`⚡ Executing statement ${i + 1}/${statements.length}...`)
      
      try {
        // Execute via Supabase's RPC function for raw SQL
        const { error } = await supabase.rpc('exec_sql', { 
          sql_query: statement + ';' 
        })
        
        if (error) {
          console.warn(`⚠️ Statement ${i + 1} failed (might be expected):`, error.message)
        } else {
          successCount++
        }
      } catch (err) {
        console.warn(`⚠️ Statement ${i + 1} error:`, err.message)
      }
    }
    
    console.log(`✅ Successfully executed ${successCount}/${statements.length} statements`)
    
    // Step 4: Manual task insertion with the exact schedule
    console.log('📋 Inserting corrected tasks with exact schedule...')
    
    // Get project start date
    const { data: projectSettings } = await supabase
      .from('project_settings')
      .select('project_start_date')
      .eq('id', 'default')
      .single()
    
    const projectStartDate = projectSettings?.project_start_date || '2025-09-10'
    console.log('📅 Project start date:', projectStartDate)
    
    // Get vehicles to create tasks for
    const { data: vehicles } = await supabase
      .from('vehicles')
      .select('*')
      .order('id')
    
    console.log(`🚗 Found ${vehicles?.length || 0} vehicles`)
    
    // Create the exact tasks as per your schedule
    const tasksToInsert = []
    
    vehicles?.forEach(vehicle => {
      const vehicleDate = new Date(projectStartDate)
      vehicleDate.setDate(vehicleDate.getDate() + (vehicle.day - 1))
      const dateStr = vehicleDate.toISOString().split('T')[0]
      
      if (vehicle.time_slot?.includes('AM')) {
        // AM vehicles - morning tasks 1-4
        tasksToInsert.push(
          {
            vehicle_id: vehicle.id,
            name: 'Vehicle Inspection',
            description: 'Comprehensive vehicle inspection and documentation',
            status: 'Pending',
            assigned_to: 'TM002',
            priority: 'High',
            estimated_duration: 0.021,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '08:30',
            end_time: '08:40',
            timeslot_bucket: 'morning',
            sub_task_order: 1,
            duration_minutes: 10,
            task_template_id: 'vehicle_inspection',
            is_recurring: false,
            installation_step: 1,
            location: vehicle.location,
            category: 'inspection',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'GPS Installation',
            description: 'Install and mount GPS tracking device',
            status: 'Pending',
            assigned_to: 'TM002',
            priority: 'High',
            estimated_duration: 0.125,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '08:40',
            end_time: '09:40',
            timeslot_bucket: 'morning',
            sub_task_order: 2,
            duration_minutes: 60,
            task_template_id: 'gps_installation',
            is_recurring: false,
            installation_step: 2,
            location: vehicle.location,
            category: 'installation',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Fuel Sensor Installation',
            description: 'Install fuel level sensors in tank(s)',
            status: 'Pending',
            assigned_to: 'TM003',
            priority: 'High',
            estimated_duration: 0.25,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '08:30',
            end_time: '10:30',
            timeslot_bucket: 'morning',
            sub_task_order: 3,
            duration_minutes: 120,
            task_template_id: 'fuel_sensor_install',
            is_recurring: false,
            installation_step: 3,
            location: vehicle.location,
            category: 'installation',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'System Configuration',
            description: 'Configure GPS and fuel monitoring systems',
            status: 'Pending',
            assigned_to: 'TM001',
            priority: 'High',
            estimated_duration: 0.042,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '09:00',
            end_time: '09:30',
            timeslot_bucket: 'morning',
            sub_task_order: 4,
            duration_minutes: 30,
            task_template_id: 'system_config',
            is_recurring: false,
            installation_step: 4,
            location: vehicle.location,
            category: 'configuration',
            tags: []
          },
          // AM vehicles - afternoon completion tasks (5-7)
          {
            vehicle_id: vehicle.id,
            name: 'Fuel Sensor Calibration',
            description: 'Calibrate fuel sensors for accurate readings',
            status: 'Pending',
            assigned_to: 'TM003',
            priority: 'High',
            estimated_duration: 0.125,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '13:30',
            end_time: '14:30',
            timeslot_bucket: 'afternoon',
            sub_task_order: 5,
            duration_minutes: 60,
            task_template_id: 'fuel_calibration',
            is_recurring: false,
            installation_step: 5,
            location: vehicle.location,
            category: 'calibration',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Quality Assurance',
            description: 'Final QA inspection and system validation',
            status: 'Pending',
            assigned_to: 'TM001',
            priority: 'High',
            estimated_duration: 0.125,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '14:30',
            end_time: '15:30',
            timeslot_bucket: 'afternoon',
            sub_task_order: 6,
            duration_minutes: 60,
            task_template_id: 'quality_assurance',
            is_recurring: false,
            installation_step: 6,
            location: vehicle.location,
            category: 'qa',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Documentation',
            description: 'Complete installation documentation and handover',
            status: 'Pending',
            assigned_to: 'TM005',
            priority: 'Medium',
            estimated_duration: 0.083,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '15:30',
            end_time: '15:50',
            timeslot_bucket: 'afternoon',
            sub_task_order: 7,
            duration_minutes: 20,
            task_template_id: 'final_documentation',
            is_recurring: false,
            installation_step: 7,
            location: vehicle.location,
            category: 'documentation',
            tags: []
          }
        )
      } else if (vehicle.time_slot?.includes('PM')) {
        // PM vehicles - afternoon tasks (matching your exact schedule)
        tasksToInsert.push(
          {
            vehicle_id: vehicle.id,
            name: 'Fuel Sensor Installation',
            description: 'Install fuel level sensors in tank(s)',
            status: 'Pending',
            assigned_to: 'TM003',
            priority: 'High',
            estimated_duration: 0.25,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '13:30',
            end_time: '15:30',
            timeslot_bucket: 'afternoon',
            sub_task_order: 1,
            duration_minutes: 120,
            task_template_id: 'fuel_sensor_install',
            is_recurring: false,
            installation_step: 1,
            location: vehicle.location,
            category: 'installation',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'System Configuration',
            description: 'Configure GPS and fuel monitoring systems',
            status: 'Pending',
            assigned_to: 'TM001',
            priority: 'High',
            estimated_duration: 0.042,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '13:50',
            end_time: '14:20',
            timeslot_bucket: 'afternoon',
            sub_task_order: 2,
            duration_minutes: 30,
            task_template_id: 'system_config',
            is_recurring: false,
            installation_step: 2,
            location: vehicle.location,
            category: 'configuration',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Fuel Sensor Calibration',
            description: 'Calibrate fuel sensors for accurate readings',
            status: 'Pending',
            assigned_to: 'TM003',
            priority: 'High',
            estimated_duration: 0.125,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '15:30',
            end_time: '16:30',
            timeslot_bucket: 'afternoon',
            sub_task_order: 3,
            duration_minutes: 60,
            task_template_id: 'fuel_calibration',
            is_recurring: false,
            installation_step: 3,
            location: vehicle.location,
            category: 'calibration',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Quality Assurance',
            description: 'Final QA inspection and system validation',
            status: 'Pending',
            assigned_to: 'TM001',
            priority: 'High',
            estimated_duration: 0.021,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '16:30',
            end_time: '16:40',
            timeslot_bucket: 'afternoon',
            sub_task_order: 4,
            duration_minutes: 10,
            task_template_id: 'quality_assurance',
            is_recurring: false,
            installation_step: 4,
            location: vehicle.location,
            category: 'qa',
            tags: []
          },
          {
            vehicle_id: vehicle.id,
            name: 'Documentation',
            description: 'Complete installation documentation and handover',
            status: 'Pending',
            assigned_to: 'TM005',
            priority: 'Medium',
            estimated_duration: 0.021,
            start_date: dateStr,
            end_date: dateStr,
            duration_days: 1,
            start_time: '16:40',
            end_time: '16:50',
            timeslot_bucket: 'afternoon',
            sub_task_order: 5,
            duration_minutes: 10,
            task_template_id: 'final_documentation',
            is_recurring: false,
            installation_step: 5,
            location: vehicle.location,
            category: 'documentation',
            tags: []
          }
        )
      }
    })
    
    // Add single lunch break for each work day
    const workDays = [1,2,3,4,5,6,7,8,10,11,12,13,14]
    
    workDays.forEach(day => {
      const lunchDate = new Date(projectStartDate)
      lunchDate.setDate(lunchDate.getDate() + (day - 1))
      const dateStr = lunchDate.toISOString().split('T')[0]
      
      const location = day <= 8 ? 'Bahir Dar' : (day <= 12 ? 'Kombolcha' : 'Addis Ababa')
      
      tasksToInsert.push({
        vehicle_id: null,
        name: 'Lunch Break',
        description: 'Daily lunch break for all team members - 12:30 PM to 1:30 PM',
        status: 'Completed',
        assigned_to: 'All Team',
        priority: 'Low',
        estimated_duration: 0.125,
        start_date: dateStr,
        end_date: dateStr,
        duration_days: 1,
        start_time: '12:30',
        end_time: '13:30',
        timeslot_bucket: 'lunch',
        sub_task_order: 1,
        duration_minutes: 60,
        task_template_id: 'lunch_break',
        is_recurring: true,
        installation_step: 0,
        location: location,
        category: 'break',
        tags: []
      })
    })
    
    console.log(`📋 Inserting ${tasksToInsert.length} corrected tasks...`)
    
    // Insert tasks in batches to avoid timeout
    const batchSize = 50
    for (let i = 0; i < tasksToInsert.length; i += batchSize) {
      const batch = tasksToInsert.slice(i, i + batchSize)
      console.log(`⚡ Inserting batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(tasksToInsert.length/batchSize)}...`)
      
      const { error } = await supabase
        .from('tasks')
        .insert(batch)
      
      if (error) {
        console.error('❌ Batch insert error:', error)
        throw error
      }
    }
    
    console.log('✅ All corrected tasks inserted successfully!')
    
    // Step 5: Verify the results
    const { data: finalTasks, error: countError } = await supabase
      .from('tasks')
      .select('name, count', { count: 'exact' })
    
    if (countError) {
      console.warn('⚠️ Could not verify task count:', countError)
    } else {
      console.log(`📊 Final task count: ${finalTasks?.length || 0}`)
      
      // Count lunch breaks
      const lunchBreaks = finalTasks?.filter(t => t.name === 'Lunch Break')?.length || 0
      console.log(`🍽️ Lunch breaks: ${lunchBreaks} (should be 13)`)
    }
    
    console.log('')
    console.log('🎉 CORRECTED SEED DATA APPLIED SUCCESSFULLY!')
    console.log('')
    console.log('✅ Your Gantt chart should now display:')
    console.log('   - Single lunch break per day (12:30-13:30)')
    console.log('   - Correct task timing for AM/PM vehicles')
    console.log('   - Proper GPS installation tasks')
    console.log('   - Exact schedule as per your image')
    console.log('')
    console.log('🔄 Next: Hard refresh your browser (Ctrl+F5) to see the changes')
    
  } catch (error) {
    console.error('❌ Failed to apply seed data:', error)
    process.exit(1)
  }
}

applyCorrectedSeedData()
