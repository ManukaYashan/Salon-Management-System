const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = process.env.PORT || 3000;

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

let supabase;
try {
  supabase = createClient(supabaseUrl, supabaseKey);
} catch (error) {
  console.warn("Warning: Failed to initialize Supabase client. Please ensure SUPABASE_URL and SUPABASE_ANON_KEY are set in your .env file.");
}

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend is live and breathing!' });
});


const requireTenant = (req, res, next) => {
  const salonId = req.headers['x-salon-id'];
  if (!salonId) {
    return res.status(400).json({ error: 'SaaS Firewall: Missing Tenant ID' });
  }
  req.salonId = salonId;
  next();
};

app.use(requireTenant);


app.get('/api/services', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized. Check server configuration.' });
    }

    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('salon_id', req.salonId)
      .order('category', { ascending: true });

    if (error) {
      console.error('Supabase query error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching services:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching services' });
  }
});

app.get('/api/stylists', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { data, error } = await supabase
      .from('user_roles')
      .select('email')
      .eq('role', 'stylist')
      .eq('salon_id', req.salonId);

    if (error) {
      console.error('Supabase query error (stylists):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching stylists:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching stylists' });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized. Check server configuration.' });
    }

    const {
      service_id,
      customer_name,
      customer_email,
      appointment_date,
      appointment_time,
      stylist_email
    } = req.body;

    if (!service_id || !customer_name || !customer_email || !appointment_date || !appointment_time || !stylist_email) {
      return res.status(400).json({ error: 'Missing required appointment fields including targeted stylist and client email.' });
    }

    // Double-booking firewall: query for existing reservations sitting on this exact target vector
    const { data: existingReservations, error: checkError } = await supabase
      .from('appointments')
      .select('id')
      .eq('appointment_date', appointment_date)
      .eq('appointment_time', appointment_time)
      .eq('stylist_email', stylist_email)
      .neq('status', 'cancelled')
      .eq('salon_id', req.salonId);

    if (checkError) {
      console.error('Supabase verification error (appointments):', checkError);
      return res.status(500).json({ error: 'Failed to verify schedule availability.' });
    }

    if (existingReservations && existingReservations.length > 0) {
      // Direct hard stop to avoid database double-booking mutation
      return res.status(409).json({ error: 'This time slot is already booked. Please choose another time.' });
    }

    const { data, error } = await supabase
      .from('appointments')
      .insert([{
        service_id,
        customer_name,
        customer_email,
        appointment_date,
        appointment_time,
        stylist_email,
        salon_id: req.salonId
      }])
      .select();

    if (error) {
      console.error('Supabase insert error (appointments):', error);
      return res.status(500).json({ error: error.message });
    }

    console.log('Successfully created appointment:', data[0]);
    res.status(201).json({
      message: 'Appointment reserved successfully!',
      data: data[0]
    });
  } catch (err) {
    console.error('Unexpected error creating appointment:', err);
    res.status(500).json({ error: 'An unexpected error occurred while processing the appointment request' });
  }
});

app.get('/api/admin/appointments', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized. Check server configuration.' });
    }

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        services (
          name,
          price,
          duration_minutes
        )
      `)
      .eq('salon_id', req.salonId)
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });

    if (error) {
      console.error('Supabase query error (admin appointments):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching admin appointments:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching appointments' });
  }
});

app.patch('/api/admin/appointments/:id/status', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized. Check server configuration.' });
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'Appointment ID parameter is missing.' });
    }

    if (!['approved', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: "Invalid status provided. Valid options are 'approved' or 'cancelled'." });
    }

    const { data, error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select();

    if (error) {
      console.error('Supabase update error (admin status):', error);
      return res.status(500).json({ error: error.message });
    }

    if (!data || data.length === 0) {
      return res.status(404).json({ error: 'Appointment not found with the provided ID.' });
    }

    console.log(`Appointment ${id} status changed to ${status}`);
    res.json({
      message: `Appointment successfully marked as ${status}.`,
      data: data[0]
    });
  } catch (err) {
    console.error('Unexpected error updating appointment status:', err);
    res.status(500).json({ error: 'An unexpected error occurred while processing the status update request' });
  }
});

app.get('/api/auth/role/:email', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { email } = req.params;

    if (!email) {
      return res.status(400).json({ error: 'Email parameter is required.' });
    }

    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('email', email)
      .eq('salon_id', req.salonId);

    if (error) {
      console.error('Supabase query error (auth role):', error);
      return res.status(500).json({ error: error.message });
    }

    if (data && data.length > 0) {
      return res.json({ role: data[0].role });
    }

    // Default fallback if user is not physically listed in the user_roles table
    return res.json({ role: 'client' });
  } catch (err) {
    console.error('Unexpected error fetching user role:', err);
    res.status(500).json({ error: 'An unexpected error occurred while checking user role.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('salon_id', req.salonId)
      .order('category', { ascending: true });

    if (error) {
      console.error('Supabase query error (products):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching products:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching products.' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { customer_email, total_amount, items } = req.body;

    if (!customer_email || total_amount === undefined || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Missing required fields: customer_email, valid total_amount, or items array.' });
    }

    // 1. Register the core order
    const { data: orderData, error: orderError } = await supabase
      .from('orders')
      .insert([{
        customer_email,
        total_amount,
        status: 'pending',
        salon_id: req.salonId
      }])
      .select()
      .single();

    if (orderError) {
      console.error('Supabase query error (insert order):', orderError);
      return res.status(500).json({ error: orderError.message });
    }

    const orderId = orderData.id;

    // 2. Iterate payload array and shape relational bindings
    const orderItemsToInsert = items.map(item => ({
      order_id: orderId,
      product_id: item.product_id || item.id, // Fallback to handle raw product shape or explicit ID
      quantity: item.quantity,
      price_at_purchase: item.price,
      salon_id: req.salonId
    }));

    // 3. Batch inject the order line items
    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItemsToInsert);

    if (itemsError) {
      console.error('Supabase query error (insert order items):', itemsError);
      return res.status(500).json({ error: itemsError.message });
    }

    res.status(201).json({
      message: 'Order successfully created.',
      order: orderData
    });

  } catch (err) {
    console.error('Unexpected error processing retail order:', err);
    res.status(500).json({ error: 'An unexpected server error occurred while finalizing the checkout procedure.' });
  }
});

app.get('/api/stylist/appointments/:email', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { email } = req.params;

    if (!email) {
      return res.status(400).json({ error: 'Stylist email parameter is missing.' });
    }

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        services (
          name,
          duration_minutes
        )
      `)
      .eq('stylist_email', email)
      .eq('salon_id', req.salonId)
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });

    if (error) {
      console.error('Supabase query error (stylist appointments):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching stylist appointments:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching your schedule.' });
  }
});

app.patch('/api/stylist/appointments/:id/complete', async (req, res) => {
  try {
    if (!supabase) {
      return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: 'Appointment ID is missing.' });
    }

    const { data, error } = await supabase
      .from('appointments')
      .update({ status: 'completed' })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select()
      .single();

    if (error) {
      console.error('Supabase query error (complete appointment):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Appointment marked as completed.', data });
  } catch (err) {
    console.error('Unexpected error completing appointment:', err);
    res.status(500).json({ error: 'An unexpected error occurred while completing the appointment.' });
  }
});

app.post('/api/stylist/inventory/use', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { stylist_email, product_id, quantity } = req.body;

    if (!stylist_email || !product_id || quantity === undefined) {
      return res.status(400).json({ error: 'Missing required fields: stylist_email, product_id, quantity' });
    }

    // Action 1: Query the products table and decrement stock_quantity
    const { data: currentProduct, error: fetchError } = await supabase
      .from('products')
      .select('stock_quantity')
      .eq('id', product_id)
      .eq('salon_id', req.salonId)
      .single();

    if (fetchError) {
      console.error('Error fetching product for inventory use:', fetchError);
      return res.status(500).json({ error: 'Failed to access product inventory.' });
    }

    const newQuantity = (currentProduct.stock_quantity || 0) - quantity;

    const { error: updateError } = await supabase
      .from('products')
      .update({ stock_quantity: newQuantity })
      .eq('id', product_id)
      .eq('salon_id', req.salonId);

    if (updateError) {
      console.error('Error updating product inventory:', updateError);
      return res.status(500).json({ error: 'Failed to decrement product inventory.' });
    }

    // Action 2: Insert into internal_usage
    const { error: insertError } = await supabase
      .from('internal_usage')
      .insert([{
        salon_id: req.salonId,
        stylist_email,
        product_id,
        quantity_used: quantity
      }]);

    if (insertError) {
      console.error('Error logging internal usage:', insertError);
      return res.status(500).json({ error: 'Inventory updated, but failed to log internal usage.' });
    }

    res.status(201).json({ message: 'Inventory successfully consumed', stock_quantity: newQuantity });
  } catch (err) {
    console.error('Unexpected error during inventory usage:', err);
    res.status(500).json({ error: 'An unexpected error occurred while reporting inventory usage.' });
  }
});

app.get('/api/availability', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { date, stylist_id, duration } = req.query;

    if (!date || !stylist_id) {
      return res.status(400).json({ error: 'Missing date or stylist_id parameters.' });
    }

    // Requested service duration (default 30 min); calculate required contiguous blocks
    const requestedDuration = Math.max(30, Number(duration) || 30);
    const blocksNeeded = Math.ceil(requestedDuration / 30);

    // ── STEP 1: Generate the full day's 30-minute time grid (09:00–17:00) ──
    const allSlots = [];
    for (let h = 9; h < 17; h++) {
      const formattedH = String(h).padStart(2, '0');
      allSlots.push(`${formattedH}:00`, `${formattedH}:30`);
    }

    // ── STEP 2: Query existing non-cancelled appointments WITH their service durations ──
    const { data: existingAppts, error } = await supabase
      .from('appointments')
      .select('appointment_time, service_id, status, services ( duration_minutes )')
      .eq('stylist_email', stylist_id)
      .eq('appointment_date', date)
      .neq('status', 'cancelled')
      .eq('salon_id', req.salonId);

    if (error) {
      console.error('Availability fetch error:', error);
      return res.status(500).json({ error: error.message });
    }

    // ── STEP 3: Build the occupied slots set ──
    // For each existing appointment, calculate how many 30-min blocks it physically
    // occupies and mark every one of those blocks as taken.
    const occupiedSlots = new Set();

    for (const appt of existingAppts) {
      const timeStr = appt.appointment_time.substring(0, 5); // "HH:mm"
      const [h, m] = timeStr.split(':').map(Number);
      let startMinutes = h * 60 + m;

      // Determine how many blocks this existing appointment consumes:
      // - Blocked/break slots occupy exactly 1 block (30 min)
      // - Real appointments use their service's duration_minutes
      let apptDuration = 30; // default fallback
      if (appt.status !== 'blocked' && appt.services && appt.services.duration_minutes) {
        apptDuration = appt.services.duration_minutes;
      }
      const apptBlocks = Math.ceil(apptDuration / 30);

      for (let i = 0; i < apptBlocks; i++) {
        const occH = Math.floor(startMinutes / 60);
        const occM = startMinutes % 60;
        occupiedSlots.add(`${String(occH).padStart(2, '0')}:${String(occM).padStart(2, '0')}`);
        startMinutes += 30;
      }
    }

    // ── STEP 4: The Tetris Math ──
    // For each candidate start time, verify that `blocksNeeded` contiguous
    // slots ahead of it are ALL unoccupied AND fit before 17:00.
    const closingMinutes = 17 * 60; // 17:00 hard boundary
    const validStartTimes = [];

    for (const slot of allSlots) {
      const [sH, sM] = slot.split(':').map(Number);
      const startMin = sH * 60 + sM;
      const endMin = startMin + (blocksNeeded * 30);

      // Hard boundary: the appointment must finish by closing time
      if (endMin > closingMinutes) continue;

      // Check every contiguous block is free
      let allFree = true;
      for (let b = 0; b < blocksNeeded; b++) {
        const checkMin = startMin + (b * 30);
        const checkH = Math.floor(checkMin / 60);
        const checkM = checkMin % 60;
        const checkStr = `${String(checkH).padStart(2, '0')}:${String(checkM).padStart(2, '0')}`;

        if (occupiedSlots.has(checkStr)) {
          allFree = false;
          break;
        }
      }

      if (allFree) {
        validStartTimes.push(slot);
      }
    }

    res.json(validStartTimes);
  } catch (err) {
    console.error('Unexpected error fetching availability:', err);
    res.status(500).json({ error: 'An unexpected error occurred while calculating availability.' });
  }
});

app.post('/api/stylist/block-time', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { stylist_email, date, time, duration } = req.body;

    if (!stylist_email || !date || !time || !duration) {
      return res.status(400).json({ error: 'Stylist email, date, time, and duration are required to block schedule.' });
    }

    const durationMinutes = Number(duration);
    if (isNaN(durationMinutes) || durationMinutes <= 0) {
      return res.status(400).json({ error: 'Duration must be a valid positive number.' });
    }

    // Helper logic to traverse time map sequentially in 30min ticks
    const slots = [];
    let [hours, minutes] = time.split(':').map(Number);
    let totalMinutes = hours * 60 + (minutes || 0);
    const numSlots = Math.max(1, Math.ceil(durationMinutes / 30));

    for (let i = 0; i < numSlots; i++) {
      const currentH = Math.floor(totalMinutes / 60);
      const currentM = totalMinutes % 60;
      // Format as postgres TIME type syntax HH:mm:00
      const formattedTime = `${String(currentH).padStart(2, '0')}:${String(currentM).padStart(2, '0')}:00`;
      slots.push(formattedTime);
      totalMinutes += 30;
    }

    // Map time arrays into full Supabase row payloads
    const blockRecords = slots.map(slotTime => ({
      stylist_email: stylist_email,
      appointment_date: date,
      appointment_time: slotTime,
      customer_email: 'N/A',
      customer_name: 'Break',
      service_id: null,
      status: 'blocked',
      salon_id: req.salonId
    }));

    // Inject batch to Supabase
    const { error } = await supabase
      .from('appointments')
      .insert(blockRecords);

    if (error) {
      console.error('Stylist block time error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json({ message: `Successfully blocked ${slots.length} time slot(s).` });
  } catch (err) {
    console.error('Unexpected error blocking time:', err);
    res.status(500).json({ error: 'An unexpected error occurred while locking your schedule.' });
  }
});

app.get('/api/client/appointments/:email', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { email } = req.params;

    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        services (
          name,
          price,
          duration_minutes
        )
      `)
      .eq('customer_email', email)
      .eq('salon_id', req.salonId)
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true });

    if (error) {
      console.error('Supabase query error (client appointments):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching client appointments:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching your schedule.' });
  }
});

app.patch('/api/client/appointments/:id/cancel', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { id } = req.params;

    const { data: currentAppt, error: fetchErr } = await supabase
      .from('appointments')
      .select('status')
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .single();

    if (fetchErr) return res.status(500).json({ error: fetchErr.message });
    if (!currentAppt) return res.status(404).json({ error: 'Appointment not found.' });

    if (currentAppt.status === 'completed') {
      return res.status(400).json({ error: 'Cannot cancel an appointment that has already been completed.' });
    }

    const { data, error } = await supabase
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.json({ message: 'Appointment cancelled.', data });
  } catch (err) {
    console.error('Unexpected error cancelling client appointment:', err);
    res.status(500).json({ error: 'An unexpected error occurred while processing.' });
  }
});

app.get('/api/client/orders/:email', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { email } = req.params;

    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          quantity,
          price_at_purchase,
          products (
            name,
            category
          )
        )
      `)
      .eq('customer_email', email)
      .eq('salon_id', req.salonId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase query error (client orders):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching client orders:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching your orders.' });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { customer_name, customer_email, event_date, location, party_size, notes } = req.body;

    if (!customer_name || !customer_email || !event_date || !location || !party_size) {
      return res.status(400).json({ error: 'Missing required VIP event fields.' });
    }

    const { data, error } = await supabase
      .from('event_requests')
      .insert([{
        customer_name,
        customer_email,
        event_date,
        location,
        party_size,
        notes,
        salon_id: req.salonId
      }])
      .select();

    if (error) {
      console.error('Supabase insert error (events):', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json({ message: 'VIP Event request submitted successfully.', data: data[0] });
  } catch (err) {
    console.error('Unexpected error processing event request:', err);
    res.status(500).json({ error: 'An unexpected error occurred while processing the event.' });
  }
});

app.get('/api/admin/events', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { data, error } = await supabase
      .from('event_requests')
      .select('*')
      .eq('salon_id', req.salonId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase query error (admin events):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching admin events:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching events.' });
  }
});

app.patch('/api/admin/events/:id/quote', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { id } = req.params;
    const { quoted_price } = req.body;

    if (quoted_price === undefined || quoted_price === null) {
      return res.status(400).json({ error: 'Missing quoted_price in the request body.' });
    }

    const { data, error } = await supabase
      .from('event_requests')
      .update({ quoted_price, status: 'quoted' })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select()
      .single();

    if (error) {
      console.error('Supabase update error (quote event):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json({ message: 'Event successfully quoted.', data });
  } catch (err) {
    console.error('Unexpected error quoting event:', err);
    res.status(500).json({ error: 'An unexpected error occurred while quoting the event.' });
  }
});

app.get('/api/client/events/:email', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { email } = req.params;

    const { data, error } = await supabase
      .from('event_requests')
      .select('*')
      .eq('customer_email', email)
      .eq('salon_id', req.salonId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase query error (client events):', error);
      return res.status(500).json({ error: error.message });
    }

    res.json(data);
  } catch (err) {
    console.error('Unexpected error fetching client events:', err);
    res.status(500).json({ error: 'An unexpected error occurred while fetching your events.' });
  }
});

app.get('/api/admin/analytics', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    // 1. Fetch completed appointments and calculate service revenue
    const { data: appointments, error: apptError } = await supabase
      .from('appointments')
      .select(`
        id,
        status,
        services (
          price
        )
      `)
      .eq('status', 'completed')
      .eq('salon_id', req.salonId);

    if (apptError) {
      console.error('Analytics appt error:', apptError);
      return res.status(500).json({ error: 'Failed to fetch appointments data.' });
    }

    const totalAppointments = appointments ? appointments.length : 0;
    const totalServiceRevenue = appointments ? appointments.reduce((sum, appt) => sum + (appt.services?.price || 0), 0) : 0;

    // 2. Fetch orders and calculate product revenue
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('total_amount')
      .eq('salon_id', req.salonId);

    if (ordersError) {
      console.error('Analytics orders error:', ordersError);
      return res.status(500).json({ error: 'Failed to fetch orders data.' });
    }

    const totalProductRevenue = orders ? orders.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0) : 0;

    const totalRevenue = totalServiceRevenue + totalProductRevenue;

    // 3. Fetch Low Stock Alerts
    const { data: lowStockAlerts, error: stockError } = await supabase
      .from('products')
      .select('*')
      .lt('stock_quantity', 10)
      .eq('salon_id', req.salonId);

    if (stockError) {
      console.error('Analytics stock error:', stockError);
      return res.status(500).json({ error: 'Failed to fetch stock alerts.' });
    }

    res.json({
      totalRevenue,
      totalAppointments,
      lowStockAlerts: lowStockAlerts || []
    });

  } catch (err) {
    console.error('Unexpected error tracking analytics:', err);
    res.status(500).json({ error: 'An unexpected error occurred building the analytics payload.' });
  }
});

app.post('/api/admin/stylists', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required.' });
    }

    const { data, error } = await supabase
      .from('user_roles')
      .insert([{ email, role: 'stylist', salon_id: req.salonId }])
      .select();

    if (error) {
      console.error('Stylist creation error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json(data[0]);
  } catch (err) {
    console.error('Unexpected error creating stylist:', err);
    res.status(500).json({ error: 'An unexpected error occurred while creating the stylist.' });
  }
});

app.post('/api/admin/products', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { name, price, description, image_url, stock_quantity } = req.body;

    if (!name || price === undefined || stock_quantity === undefined) {
      return res.status(400).json({ error: 'Name, price, and stock quantity are required.' });
    }

    const { data, error } = await supabase
      .from('products')
      .insert([{ name, price, description, image_url, stock_quantity, salon_id: req.salonId }])
      .select();

    if (error) {
      console.error('Product creation error:', error);
      return res.status(500).json({ error: error.message });
    }

    res.status(201).json(data[0]);
  } catch (err) {
    console.error('Unexpected error creating product:', err);
    res.status(500).json({ error: 'An unexpected error occurred while creating the product.' });
  }
});

app.patch('/api/admin/products/:id/restock', async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Supabase client is not initialized.' });

    const { id } = req.params;
    const { added_quantity } = req.body;

    if (!id || added_quantity === undefined) {
      return res.status(400).json({ error: 'Product ID and added_quantity are required.' });
    }

    const increment = Number(added_quantity);
    if (isNaN(increment) || increment <= 0) {
      return res.status(400).json({ error: 'added_quantity must be a valid positive number.' });
    }

    // 1. Fetch current stock
    const { data: currentProduct, error: fetchError } = await supabase
      .from('products')
      .select('stock_quantity')
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .single();

    if (fetchError) {
      console.error('Admin restock fetch error:', fetchError);
      return res.status(500).json({ error: 'Failed to access product inventory.' });
    }

    const currentStock = currentProduct.stock_quantity || 0;
    const newStock = currentStock + increment;

    // 2. Update stock
    const { data: updatedProduct, error: updateError } = await supabase
      .from('products')
      .update({ stock_quantity: newStock })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select()
      .single();

    if (updateError) {
      console.error('Admin restock update error:', updateError);
      return res.status(500).json({ error: 'Failed to update product inventory.' });
    }

    res.json({ message: 'Product successfully restocked.', data: updatedProduct });
  } catch (err) {
    console.error('Unexpected error restocking product:', err);
    res.status(500).json({ error: 'An unexpected server error occurred during restock.' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { customer_email, total_amount, items } = req.body;
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert([{ customer_email, total_amount, salon_id: req.salonId, status: 'pending' }])
      .select()
      .single();
    if (orderError) throw orderError;
    
    if (items && items.length > 0) {
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.id,
        quantity: item.quantity,
        price_at_purchase: item.price,
        salon_id: req.salonId
      }));
      await supabase.from('order_items').insert(orderItems);
    }
    res.json(order);
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/orders', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*, product:products!order_items_product_id_fkey(name, price))')
      .eq('salon_id', req.salonId)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data || []);
  } catch(err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

app.patch('/api/admin/orders/:id/fulfill', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', id)
      .eq('salon_id', req.salonId);
      
    if (itemsError) throw itemsError;

    if (orderItems && orderItems.length > 0) {
      for (const item of orderItems) {
        const { data: product } = await supabase
          .from('products')
          .select('stock_quantity')
          .eq('id', item.product_id)
          .eq('salon_id', req.salonId)
          .single();
          
        if (product) {
          const newStock = Math.max(0, product.stock_quantity - item.quantity);
          const { error: updateError } = await supabase
            .from('products')
            .update({ stock_quantity: newStock })
            .eq('id', item.product_id)
            .eq('salon_id', req.salonId);
            
          if (updateError) throw updateError;
        }
      }
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'completed' })
      .eq('id', id)
      .eq('salon_id', req.salonId)
      .select()
      .single();
      
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
  } catch(err) {
    res.status(500).json({ error: 'Server Error: ' + err.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server listening at http://localhost:${port}`);
});
