import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Send } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useTickets } from '../../context/TicketContext';
import {
  SLA_HOURS_BY_PRIORITY,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../../data/mockData';

function CreateTicket() {
  const { user } = useAuth();
  const { createTicket } = useTickets();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerRef: user?.customerRef || 'CUS-NEW',
    phoneNumber: user?.phone || '',
    category: 'Technical',
    priority: 'Medium',
    subject: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.customerRef.trim()) {
      next.customerRef = 'Customer reference is required.';
    }
    if (!form.phoneNumber.trim()) {
      next.phoneNumber = 'Phone number is required.';
    }
    if (!form.subject.trim() || form.subject.trim().length < 5) {
      next.subject = 'Please enter a subject of at least 5 characters.';
    }
    if (!form.description.trim() || form.description.trim().length < 15) {
      next.description = 'Please provide at least 15 characters describing the issue.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await createTicket(form);
      navigate(`/customer/tickets/${created.id}`, {
        state: { createdSuccess: true },
      });
    } catch (err) {
      setSubmitError(err.message || 'Unable to create ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Create Support Ticket"
      subtitle="Submit a new call center support request"
    >
      <div className="page-header">
        <div>
          <h2 className="page-header-title">New Support Request</h2>
          <p className="page-header-subtitle">
            Complete the details below so our agents can route and resolve your issue quickly.
          </p>
        </div>
        <Link to="/customer/my-tickets" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          Back to My Tickets
        </Link>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Ticket Details</h3>
              <p className="card-subtitle">All required fields are marked with *</p>
            </div>
          </div>
          <div className="card-body">
            {submitError && (
              <div className="alert alert-danger" style={{ marginBottom: 16 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{submitError}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
              noValidate
            >
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="customerRef">
                    Customer Reference <span className="form-required">*</span>
                  </label>
                  <input
                    id="customerRef"
                    type="text"
                    className={`form-control ${
                      errors.customerRef ? 'form-control-error' : ''
                    }`}
                    value={form.customerRef}
                    onChange={(e) => handleChange('customerRef', e.target.value)}
                    placeholder="e.g. CUS-40821"
                  />
                  {errors.customerRef && (
                    <span className="form-error">{errors.customerRef}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="phoneNumber">
                    Callback Phone Number <span className="form-required">*</span>
                  </label>
                  <input
                    id="phoneNumber"
                    type="tel"
                    className={`form-control ${
                      errors.phoneNumber ? 'form-control-error' : ''
                    }`}
                    value={form.phoneNumber}
                    onChange={(e) => handleChange('phoneNumber', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                  />
                  {errors.phoneNumber && (
                    <span className="form-error">{errors.phoneNumber}</span>
                  )}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="category">
                    Category <span className="form-required">*</span>
                  </label>
                  <select
                    id="category"
                    className="form-control"
                    value={form.category}
                    onChange={(e) => handleChange('category', e.target.value)}
                  >
                    {TICKET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="priority">
                    Priority <span className="form-required">*</span>
                  </label>
                  <select
                    id="priority"
                    className="form-control"
                    value={form.priority}
                    onChange={(e) => handleChange('priority', e.target.value)}
                  >
                    {TICKET_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio} ({SLA_HOURS_BY_PRIORITY[prio]}h SLA target)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="subject">
                  Subject <span className="form-required">*</span>
                </label>
                <input
                  id="subject"
                  type="text"
                  className={`form-control ${
                    errors.subject ? 'form-control-error' : ''
                  }`}
                  value={form.subject}
                  onChange={(e) => handleChange('subject', e.target.value)}
                  placeholder="Brief summary of the issue"
                />
                {errors.subject && (
                  <span className="form-error">{errors.subject}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="description">
                  Description <span className="form-required">*</span>
                </label>
                <textarea
                  id="description"
                  className={`form-control ${
                    errors.description ? 'form-control-error' : ''
                  }`}
                  value={form.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Describe the issue, affected phone lines/invoices, and any error messages..."
                  rows={5}
                />
                {errors.description && (
                  <span className="form-error">{errors.description}</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/customer/dashboard')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <Send size={16} />
                  {submitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="detail-stack">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">SLA Response Targets</h3>
            </div>
            <div className="card-body">
              <div className="breakdown-list">
                {TICKET_PRIORITIES.map((priority) => (
                  <div key={priority} className="breakdown-item">
                    <span>{priority} Priority</span>
                    <span className="breakdown-value">
                      {SLA_HOURS_BY_PRIORITY[priority]} hours
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Tips for Faster Resolution</h3>
            </div>
            <div className="card-body">
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  color: 'var(--color-text-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  fontSize: 13,
                }}
              >
                <li>Include invoice numbers for Billing inquiries.</li>
                <li>Share call timestamps and SIP error codes for Technical issues.</li>
                <li>Keep your callback phone number updated for urgent escalations.</li>
              </ul>
              <div className="alert alert-info" style={{ marginTop: 16 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  New tickets immediately enter the unassigned call center queue and are logged in the audit trail.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default CreateTicket;
