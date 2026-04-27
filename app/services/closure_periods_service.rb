# frozen_string_literal: true

# Reads admin-defined facility-wide closure date ranges from the
# Setting('closure_periods'). Used to hide slots from the booking calendars
# and reject reservations that fall inside a closure (holidays, maintenance
# days, full-shop closures).
#
# The setting value is a JSON array of:
#   { "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD", "reason": "..." }
class ClosurePeriodsService
  Period = Struct.new(:start_at, :end_at, :reason, keyword_init: true) do
    def covers?(slot)
      start_at < slot.end_at && slot.start_at < end_at
    end
  end

  def self.current
    raw = Setting.get('closure_periods')
    return [] if raw.blank?

    JSON.parse(raw).filter_map { |p| build_period(p) }
  rescue JSON::ParserError => e
    Rails.logger.error "[ClosurePeriodsService] invalid JSON in closure_periods setting: #{e.message}"
    []
  end

  def self.covers_slot?(slot)
    current.any? { |p| p.covers?(slot) }
  end

  def self.build_period(raw)
    start_date = Date.parse(raw['start_date'].to_s)
    end_date   = Date.parse(raw['end_date'].to_s)
    Period.new(
      start_at: start_date.in_time_zone.beginning_of_day,
      end_at:   end_date.in_time_zone.end_of_day,
      reason:   raw['reason'].to_s
    )
  rescue ArgumentError, TypeError
    nil
  end
  private_class_method :build_period
end
