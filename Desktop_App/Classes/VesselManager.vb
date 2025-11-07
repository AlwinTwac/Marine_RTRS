Imports System.Threading.Tasks

Public Class VesselManager
    Private db As DatabaseManager
    Public Event VesselPositionUpdated(vesselId As Integer, position As Position)

    Public Sub New()
        db = DatabaseManager.Instance
    End Sub

    Public Async Function GetActiveVesselCountAsync() As Task(Of Integer)
        Try
            Dim sql = "SELECT COUNT(*) FROM vessels WHERE is_active = 1"
            Return Await db.ExecuteScalarAsync(Of Integer)(sql, Nothing)
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetActiveVesselCountAsync")
            Return 0
        End Try
    End Function

    Public Async Function GetAllVesselsAsync() As Task(Of List(Of Vessel))
        Try
            Dim sql = "SELECT * FROM vessels WHERE is_active = 1 ORDER BY vessel_name"
            Dim rows = Await db.ExecuteReaderAsync(sql, Nothing)
            Dim vessels As New List(Of Vessel)

            For Each row In rows
                vessels.Add(MapRowToVessel(row))
            Next

            Return vessels
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetAllVesselsAsync")
            Return New List(Of Vessel)
        End Try
    End Function

    Public Async Function GetVesselByIdAsync(vesselId As Integer) As Task(Of Vessel)
        Try
            Dim sql = "SELECT * FROM vessels WHERE vessel_id = @vessel_id"
            Dim parameters As New Dictionary(Of String, Object) From {{"@vessel_id", vesselId}}
            Dim rows = Await db.ExecuteReaderAsync(sql, parameters)

            If rows.Count > 0 Then
                Dim vessel = MapRowToVessel(rows(0))
                vessel.CurrentPosition = Await GetLatestPositionAsync(vesselId)
                Return vessel
            End If

            Return Nothing
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetVesselByIdAsync")
            Return Nothing
        End Try
    End Function

    Public Async Function GetVesselsWithCurrentPositionsAsync() As Task(Of List(Of Vessel))
        Try
            Dim sql = "
                SELECT v.*, vp.latitude, vp.longitude, vp.speed_knots, vp.course_degrees, 
                       vp.heading_degrees, vp.navigation_status, vp.timestamp as position_timestamp
                FROM vessels v
                LEFT JOIN (
                    SELECT vessel_id, latitude, longitude, speed_knots, course_degrees, 
                           heading_degrees, navigation_status, timestamp,
                           ROW_NUMBER() OVER (PARTITION BY vessel_id ORDER BY timestamp DESC) as rn
                    FROM vessel_positions
                    WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
                ) vp ON v.vessel_id = vp.vessel_id AND vp.rn = 1
                WHERE v.is_active = 1
                ORDER BY v.vessel_name"

            Dim rows = Await db.ExecuteReaderAsync(sql, Nothing)
            Dim vessels As New List(Of Vessel)

            For Each row In rows
                Dim vessel = MapRowToVessel(row)
                
                ' Add current position if available
                If row.ContainsKey("latitude") AndAlso row("latitude") IsNot Nothing Then
                    vessel.CurrentPosition = New Position With {
                        .VesselId = vessel.VesselId,
                        .Latitude = db.SafeGetValue(Of Decimal)(row, "latitude"),
                        .Longitude = db.SafeGetValue(Of Decimal)(row, "longitude"),
                        .SpeedKnots = db.SafeGetValue(Of Decimal?)(row, "speed_knots"),
                        .CourseDegrees = db.SafeGetValue(Of Decimal?)(row, "course_degrees"),
                        .HeadingDegrees = db.SafeGetValue(Of Decimal?)(row, "heading_degrees"),
                        .NavigationStatus = db.SafeGetValue(Of String)(row, "navigation_status", "under_way"),
                        .Timestamp = db.SafeGetValue(Of DateTime)(row, "position_timestamp", DateTime.UtcNow)
                    }
                    vessel.LastUpdate = vessel.CurrentPosition.Timestamp
                End If

                vessels.Add(vessel)
            Next

            Return vessels
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetVesselsWithCurrentPositionsAsync")
            Return New List(Of Vessel)
        End Try
    End Function

    Public Async Function GetLatestPositionAsync(vesselId As Integer) As Task(Of Position)
        Try
            Dim sql = "SELECT * FROM vessel_positions WHERE vessel_id = @vessel_id ORDER BY timestamp DESC LIMIT 1"
            Dim parameters As New Dictionary(Of String, Object) From {{"@vessel_id", vesselId}}
            Dim rows = Await db.ExecuteReaderAsync(sql, parameters)

            If rows.Count > 0 Then
                Return MapRowToPosition(rows(0))
            End If

            Return Nothing
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetLatestPositionAsync")
            Return Nothing
        End Try
    End Function

    Public Async Function GetVesselTrackAsync(vesselId As Integer, fromTime As DateTime, toTime As DateTime) As Task(Of List(Of Position))
        Try
            Dim sql = "SELECT * FROM vessel_positions WHERE vessel_id = @vessel_id AND timestamp BETWEEN @from_time AND @to_time ORDER BY timestamp"
            Dim parameters As New Dictionary(Of String, Object) From {
                {"@vessel_id", vesselId},
                {"@from_time", fromTime},
                {"@to_time", toTime}
            }
            Dim rows = Await db.ExecuteReaderAsync(sql, parameters)
            Dim positions As New List(Of Position)

            For Each row In rows
                positions.Add(MapRowToPosition(row))
            Next

            Return positions
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetVesselTrackAsync")
            Return New List(Of Position)
        End Try
    End Function

    Public Async Function AddVesselAsync(vessel As Vessel) As Task(Of Integer)
        Try
            Dim sql = "
                INSERT INTO vessels (imo_number, vessel_name, call_sign, mmsi, vessel_type, flag_state, 
                                   gross_tonnage, length, beam, draft, owner_company, captain_name, 
                                   emergency_contact, is_active, created_at, updated_at)
                VALUES (@imo_number, @vessel_name, @call_sign, @mmsi, @vessel_type, @flag_state,
                        @gross_tonnage, @length, @beam, @draft, @owner_company, @captain_name,
                        @emergency_contact, @is_active, @created_at, @updated_at)"

            Dim parameters As New Dictionary(Of String, Object) From {
                {"@imo_number", vessel.ImoNumber},
                {"@vessel_name", vessel.VesselName},
                {"@call_sign", vessel.CallSign},
                {"@mmsi", vessel.Mmsi},
                {"@vessel_type", vessel.VesselType},
                {"@flag_state", vessel.FlagState},
                {"@gross_tonnage", vessel.GrossTonnage},
                {"@length", vessel.Length},
                {"@beam", vessel.Beam},
                {"@draft", vessel.Draft},
                {"@owner_company", vessel.OwnerCompany},
                {"@captain_name", vessel.CaptainName},
                {"@emergency_contact", vessel.EmergencyContact},
                {"@is_active", vessel.IsActive},
                {"@created_at", vessel.CreatedAt},
                {"@updated_at", vessel.UpdatedAt}
            }

            Await db.ExecuteNonQueryAsync(sql, parameters)

            ' Get the inserted vessel ID
            Dim idSql = "SELECT LAST_INSERT_ID()"
            Return Await db.ExecuteScalarAsync(Of Integer)(idSql, Nothing)
        Catch ex As Exception
            db.LogError(ex, "VesselManager.AddVesselAsync")
            Return 0
        End Try
    End Function

    Public Async Function UpdateVesselPositionAsync(vesselId As Integer, position As Position) As Task(Of Boolean)
        Try
            Dim sql = "
                INSERT INTO vessel_positions (vessel_id, latitude, longitude, speed_knots, course_degrees,
                                            heading_degrees, navigation_status, timestamp, data_source, created_at)
                VALUES (@vessel_id, @latitude, @longitude, @speed_knots, @course_degrees,
                        @heading_degrees, @navigation_status, @timestamp, @data_source, @created_at)"

            Dim parameters As New Dictionary(Of String, Object) From {
                {"@vessel_id", vesselId},
                {"@latitude", position.Latitude},
                {"@longitude", position.Longitude},
                {"@speed_knots", position.SpeedKnots},
                {"@course_degrees", position.CourseDegrees},
                {"@heading_degrees", position.HeadingDegrees},
                {"@navigation_status", position.NavigationStatus},
                {"@timestamp", position.Timestamp},
                {"@data_source", position.DataSource},
                {"@created_at", position.CreatedAt}
            }

            Await db.ExecuteNonQueryAsync(sql, parameters)

            ' Raise event for position update
            RaiseEvent VesselPositionUpdated(vesselId, position)

            Return True
        Catch ex As Exception
            db.LogError(ex, "VesselManager.UpdateVesselPositionAsync")
            Return False
        End Try
    End Function

    Public Async Function GetVesselsInAreaAsync(centerLat As Decimal, centerLon As Decimal, radiusKm As Decimal) As Task(Of List(Of Vessel))
        Try
            ' Using Haversine formula to find vessels within radius
            Dim sql = $"
                SELECT v.*, vp.latitude, vp.longitude, vp.speed_knots, vp.course_degrees,
                       vp.heading_degrees, vp.navigation_status, vp.timestamp as position_timestamp,
                       (6371 * acos(cos(radians(@center_lat)) * cos(radians(vp.latitude)) * 
                        cos(radians(vp.longitude) - radians(@center_lon)) + 
                        sin(radians(@center_lat)) * sin(radians(vp.latitude)))) AS distance_km
                FROM vessels v
                INNER JOIN (
                    SELECT vessel_id, latitude, longitude, speed_knots, course_degrees,
                           heading_degrees, navigation_status, timestamp,
                           ROW_NUMBER() OVER (PARTITION BY vessel_id ORDER BY timestamp DESC) as rn
                    FROM vessel_positions
                    WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
                ) vp ON v.vessel_id = vp.vessel_id AND vp.rn = 1
                WHERE v.is_active = 1
                HAVING distance_km <= @radius_km
                ORDER BY distance_km"

            Dim parameters As New Dictionary(Of String, Object) From {
                {"@center_lat", centerLat},
                {"@center_lon", centerLon},
                {"@radius_km", radiusKm}
            }

            Dim rows = Await db.ExecuteReaderAsync(sql, parameters)
            Dim vessels As New List(Of Vessel)

            For Each row In rows
                Dim vessel = MapRowToVessel(row)
                vessel.CurrentPosition = New Position With {
                    .VesselId = vessel.VesselId,
                    .Latitude = db.SafeGetValue(Of Decimal)(row, "latitude"),
                    .Longitude = db.SafeGetValue(Of Decimal)(row, "longitude"),
                    .SpeedKnots = db.SafeGetValue(Of Decimal?)(row, "speed_knots"),
                    .CourseDegrees = db.SafeGetValue(Of Decimal?)(row, "course_degrees"),
                    .HeadingDegrees = db.SafeGetValue(Of Decimal?)(row, "heading_degrees"),
                    .NavigationStatus = db.SafeGetValue(Of String)(row, "navigation_status", "under_way"),
                    .Timestamp = db.SafeGetValue(Of DateTime)(row, "position_timestamp", DateTime.UtcNow)
                }
                vessels.Add(vessel)
            Next

            Return vessels
        Catch ex As Exception
            db.LogError(ex, "VesselManager.GetVesselsInAreaAsync")
            Return New List(Of Vessel)
        End Try
    End Function

    Private Function MapRowToVessel(row As Dictionary(Of String, Object)) As Vessel
        Return New Vessel With {
            .VesselId = db.SafeGetValue(Of Integer)(row, "vessel_id"),
            .ImoNumber = db.SafeGetValue(Of String)(row, "imo_number"),
            .VesselName = db.SafeGetValue(Of String)(row, "vessel_name"),
            .CallSign = db.SafeGetValue(Of String)(row, "call_sign"),
            .Mmsi = db.SafeGetValue(Of String)(row, "mmsi"),
            .VesselType = db.SafeGetValue(Of String)(row, "vessel_type"),
            .FlagState = db.SafeGetValue(Of String)(row, "flag_state"),
            .GrossTonnage = db.SafeGetValue(Of Decimal?)(row, "gross_tonnage"),
            .Length = db.SafeGetValue(Of Decimal?)(row, "length"),
            .Beam = db.SafeGetValue(Of Decimal?)(row, "beam"),
            .Draft = db.SafeGetValue(Of Decimal?)(row, "draft"),
            .OwnerCompany = db.SafeGetValue(Of String)(row, "owner_company"),
            .CaptainName = db.SafeGetValue(Of String)(row, "captain_name"),
            .EmergencyContact = db.SafeGetValue(Of String)(row, "emergency_contact"),
            .IsActive = db.SafeGetValue(Of Boolean)(row, "is_active", True),
            .CreatedAt = db.SafeGetValue(Of DateTime)(row, "created_at", DateTime.Now),
            .UpdatedAt = db.SafeGetValue(Of DateTime)(row, "updated_at", DateTime.Now)
        }
    End Function

    Private Function MapRowToPosition(row As Dictionary(Of String, Object)) As Position
        Return New Position With {
            .PositionId = db.SafeGetValue(Of Long)(row, "position_id"),
            .VesselId = db.SafeGetValue(Of Integer)(row, "vessel_id"),
            .Latitude = db.SafeGetValue(Of Decimal)(row, "latitude"),
            .Longitude = db.SafeGetValue(Of Decimal)(row, "longitude"),
            .SpeedKnots = db.SafeGetValue(Of Decimal?)(row, "speed_knots"),
            .CourseDegrees = db.SafeGetValue(Of Decimal?)(row, "course_degrees"),
            .HeadingDegrees = db.SafeGetValue(Of Decimal?)(row, "heading_degrees"),
            .NavigationStatus = db.SafeGetValue(Of String)(row, "navigation_status", "under_way"),
            .Timestamp = db.SafeGetValue(Of DateTime)(row, "timestamp", DateTime.UtcNow),
            .DataSource = db.SafeGetValue(Of String)(row, "data_source", "gps"),
            .CreatedAt = db.SafeGetValue(Of DateTime)(row, "created_at", DateTime.Now)
        }
    End Function
End Class
