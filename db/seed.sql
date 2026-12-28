USE gym_management;

INSERT INTO subscription_plans (id, name, duration_months, price, description, is_active) VALUES
  (1, 'Monthly Starter', 1, 1500.00, 'Full gym floor and cardio access for 1 month', TRUE),
  (2, 'Quarterly Pro', 3, 4000.00, 'Gym floor, group conditioning, and 2 trainer check-ins', TRUE),
  (3, 'Half-Yearly Strength', 6, 7200.00, 'Unlimited access with custom strength program', TRUE),
  (4, 'Annual Elite', 12, 12999.00, 'All-access annual pass with dedicated coach review', TRUE)
ON DUPLICATE KEY UPDATE
  duration_months = VALUES(duration_months),
  price = VALUES(price),
  description = VALUES(description),
  is_active = VALUES(is_active);

INSERT INTO trainers (id, full_name, specialty, phone, email, status) VALUES
  (1, 'Arjun Mehta', 'Strength & Conditioning', '+91 98450 11223', 'arjun.mehta@ironpulse.in', 'Active'),
  (2, 'Sneha Nair', 'HIIT & Functional Mobility', '+91 98450 22334', 'sneha.nair@ironpulse.in', 'Active'),
  (3, 'Rohan Verma', 'Hypertrophy & Powerlifting', '+91 98450 33445', 'rohan.verma@ironpulse.in', 'Active'),
  (4, 'Kavya Rao', 'Core & Recovery', '+91 98450 44556', 'kavya.rao@ironpulse.in', 'On Leave')
ON DUPLICATE KEY UPDATE
  specialty = VALUES(specialty),
  phone = VALUES(phone),
  status = VALUES(status);

INSERT INTO memberships (id, member_name, email, phone, plan_id, trainer_id, start_date, end_date, status) VALUES
  (1, 'Harsh Narayan', 'harsh.narayan@bmsit.in', '+91 99001 10001', 4, 1, '2026-09-01', '2027-09-01', 'Active'),
  (2, 'Aditi Sharma', 'aditi.sharma@bmsit.in', '+91 99001 10002', 2, 2, '2026-11-15', '2027-02-15', 'Active'),
  (3, 'Vikram Joshi', 'vikram.joshi@bmsit.in', '+91 99001 10003', 3, 3, '2026-10-01', '2027-04-01', 'Active'),
  (4, 'Meera Kulkarni', 'meera.kulkarni@bmsit.in', '+91 99001 10004', 1, NULL, '2026-12-01', '2027-01-01', 'Paused'),
  (5, 'Siddharth Gowda', 'siddharth.gowda@bmsit.in', '+91 99001 10005', 1, 1, '2026-08-01', '2026-09-01', 'Expired')
ON DUPLICATE KEY UPDATE
  plan_id = VALUES(plan_id),
  trainer_id = VALUES(trainer_id),
  start_date = VALUES(start_date),
  end_date = VALUES(end_date),
  status = VALUES(status);

INSERT INTO payments (id, membership_id, plan_id, amount, payment_date, payment_method, status, reference_no) VALUES
  (1, 1, 4, 12999.00, '2026-09-01', 'UPI', 'Paid', 'UPI-20260901-8841'),
  (2, 2, 2, 4000.00, '2026-11-15', 'Card', 'Paid', 'CRD-20261115-3192'),
  (3, 3, 3, 7200.00, '2026-10-01', 'Net Banking', 'Paid', 'NET-20261001-5520'),
  (4, 4, 1, 1500.00, '2026-12-01', 'Cash', 'Pending', 'CSH-20261201-1044'),
  (5, 5, 1, 1500.00, '2026-08-01', 'UPI', 'Paid', 'UPI-20260801-7719')
ON DUPLICATE KEY UPDATE
  amount = VALUES(amount),
  payment_date = VALUES(payment_date),
  payment_method = VALUES(payment_method),
  status = VALUES(status);

INSERT INTO users (id, full_name, email, password_hash, role, trainer_id) VALUES
  (1, 'Harsh Narayan', 'admin@gym.local', 'sha256:gym_salt_admin_2026:9f461e78f06cff1b0f47bba631949ff19540a29a22761f47b9a89effe29cd01c', 'admin', NULL),
  (2, 'Arjun Mehta', 'trainer@gym.local', 'sha256:gym_salt_trainer_2026:99f8e9f5dfaebc81907c72fadf423138d99a3945d2ad8d4670178f22faffb529', 'trainer', 1)
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  password_hash = VALUES(password_hash),
  role = VALUES(role),
  trainer_id = VALUES(trainer_id);
