<Global.Microsoft.VisualBasic.CompilerServices.DesignerGenerated()>
Partial Class MainForm
    Inherits System.Windows.Forms.Form

    'Form overrides dispose to clean up the component list.
    <System.Diagnostics.DebuggerNonUserCode()>
    Protected Overrides Sub Dispose(ByVal disposing As Boolean)
        Try
            If disposing AndAlso components IsNot Nothing Then
                components.Dispose()
            End If
        Finally
            MyBase.Dispose(disposing)
        End Try
    End Sub

    'Required by the Windows Form Designer
    Private components As System.ComponentModel.IContainer

    'NOTE: The following procedure is required by the Windows Form Designer
    'It can be modified using the Windows Form Designer.  
    'Do not modify it using the code editor.
    <System.Diagnostics.DebuggerStepThrough()>
    Private Sub InitializeComponent()
        Me.MenuStrip1 = New System.Windows.Forms.MenuStrip()
        Me.FileMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.ExitMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.VesselMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.VesselTrackingMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.IncidentMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.IncidentManagementMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.AlertMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.AlertManagementMenuItem = New System.Windows.Forms.ToolStripMenuItem()
        Me.StatusStrip1 = New System.Windows.Forms.StatusStrip()
        Me.StatusLabel = New System.Windows.Forms.ToolStripStatusLabel()
        Me.ConnectionStatusLabel = New System.Windows.Forms.ToolStripStatusLabel()
        Me.TableLayoutPanel1 = New System.Windows.Forms.TableLayoutPanel()
        Me.ActiveVesselsPanel = New System.Windows.Forms.Panel()
        Me.ActiveVesselsLabel = New System.Windows.Forms.Label()
        Me.Label1 = New System.Windows.Forms.Label()
        Me.ActiveIncidentsPanel = New System.Windows.Forms.Panel()
        Me.ActiveIncidentsLabel = New System.Windows.Forms.Label()
        Me.Label2 = New System.Windows.Forms.Label()
        Me.ActiveAlertsPanel = New System.Windows.Forms.Panel()
        Me.ActiveAlertsLabel = New System.Windows.Forms.Label()
        Me.Label3 = New System.Windows.Forms.Label()
        Me.SystemStatusPanel = New System.Windows.Forms.Panel()
        Me.SystemStatusLabel = New System.Windows.Forms.Label()
        Me.Label4 = New System.Windows.Forms.Label()
        Me.RecentActivitiesGroupBox = New System.Windows.Forms.GroupBox()
        Me.RecentActivitiesListView = New System.Windows.Forms.ListView()
        Me.ColumnHeader1 = CType(New System.Windows.Forms.ColumnHeader(), System.Windows.Forms.ColumnHeader)
        Me.ColumnHeader2 = CType(New System.Windows.Forms.ColumnHeader(), System.Windows.Forms.ColumnHeader)
        Me.ColumnHeader3 = CType(New System.Windows.Forms.ColumnHeader(), System.Windows.Forms.ColumnHeader)
        Me.ColumnHeader4 = CType(New System.Windows.Forms.ColumnHeader(), System.Windows.Forms.ColumnHeader)
        Me.ColumnHeader5 = CType(New System.Windows.Forms.ColumnHeader(), System.Windows.Forms.ColumnHeader)
        Me.MenuStrip1.SuspendLayout()
        Me.StatusStrip1.SuspendLayout()
        Me.TableLayoutPanel1.SuspendLayout()
        Me.ActiveVesselsPanel.SuspendLayout()
        Me.ActiveIncidentsPanel.SuspendLayout()
        Me.ActiveAlertsPanel.SuspendLayout()
        Me.SystemStatusPanel.SuspendLayout()
        Me.RecentActivitiesGroupBox.SuspendLayout()
        Me.SuspendLayout()
        '
        'MenuStrip1
        '
        Me.MenuStrip1.ImageScalingSize = New System.Drawing.Size(20, 20)
        Me.MenuStrip1.Items.AddRange(New System.Windows.Forms.ToolStripItem() {Me.FileMenuItem, Me.VesselMenuItem, Me.IncidentMenuItem, Me.AlertMenuItem})
        Me.MenuStrip1.Location = New System.Drawing.Point(0, 0)
        Me.MenuStrip1.Name = "MenuStrip1"
        Me.MenuStrip1.Size = New System.Drawing.Size(1200, 28)
        Me.MenuStrip1.TabIndex = 0
        Me.MenuStrip1.Text = "MenuStrip1"
        '
        'FileMenuItem
        '
        Me.FileMenuItem.DropDownItems.AddRange(New System.Windows.Forms.ToolStripItem() {Me.ExitMenuItem})
        Me.FileMenuItem.Name = "FileMenuItem"
        Me.FileMenuItem.Size = New System.Drawing.Size(46, 24)
        Me.FileMenuItem.Text = "&File"
        '
        'ExitMenuItem
        '
        Me.ExitMenuItem.Name = "ExitMenuItem"
        Me.ExitMenuItem.Size = New System.Drawing.Size(108, 26)
        Me.ExitMenuItem.Text = "E&xit"
        '
        'VesselMenuItem
        '
        Me.VesselMenuItem.DropDownItems.AddRange(New System.Windows.Forms.ToolStripItem() {Me.VesselTrackingMenuItem})
        Me.VesselMenuItem.Name = "VesselMenuItem"
        Me.VesselMenuItem.Size = New System.Drawing.Size(65, 24)
        Me.VesselMenuItem.Text = "&Vessels"
        '
        'VesselTrackingMenuItem
        '
        Me.VesselTrackingMenuItem.Name = "VesselTrackingMenuItem"
        Me.VesselTrackingMenuItem.Size = New System.Drawing.Size(181, 26)
        Me.VesselTrackingMenuItem.Text = "&Vessel Tracking"
        '
        'IncidentMenuItem
        '
        Me.IncidentMenuItem.DropDownItems.AddRange(New System.Windows.Forms.ToolStripItem() {Me.IncidentManagementMenuItem})
        Me.IncidentMenuItem.Name = "IncidentMenuItem"
        Me.IncidentMenuItem.Size = New System.Drawing.Size(80, 24)
        Me.IncidentMenuItem.Text = "&Incidents"
        '
        'IncidentManagementMenuItem
        '
        Me.IncidentManagementMenuItem.Name = "IncidentManagementMenuItem"
        Me.IncidentManagementMenuItem.Size = New System.Drawing.Size(224, 26)
        Me.IncidentManagementMenuItem.Text = "&Incident Management"
        '
        'AlertMenuItem
        '
        Me.AlertMenuItem.DropDownItems.AddRange(New System.Windows.Forms.ToolStripItem() {Me.AlertManagementMenuItem})
        Me.AlertMenuItem.Name = "AlertMenuItem"
        Me.AlertMenuItem.Size = New System.Drawing.Size(56, 24)
        Me.AlertMenuItem.Text = "&Alerts"
        '
        'AlertManagementMenuItem
        '
        Me.AlertManagementMenuItem.Name = "AlertManagementMenuItem"
        Me.AlertManagementMenuItem.Size = New System.Drawing.Size(200, 26)
        Me.AlertManagementMenuItem.Text = "&Alert Management"
        '
        'StatusStrip1
        '
        Me.StatusStrip1.ImageScalingSize = New System.Drawing.Size(20, 20)
        Me.StatusStrip1.Items.AddRange(New System.Windows.Forms.ToolStripItem() {Me.StatusLabel, Me.ConnectionStatusLabel})
        Me.StatusStrip1.Location = New System.Drawing.Point(0, 748)
        Me.StatusStrip1.Name = "StatusStrip1"
        Me.StatusStrip1.Size = New System.Drawing.Size(1200, 26)
        Me.StatusStrip1.TabIndex = 1
        Me.StatusStrip1.Text = "StatusStrip1"
        '
        'StatusLabel
        '
        Me.StatusLabel.Name = "StatusLabel"
        Me.StatusLabel.Size = New System.Drawing.Size(49, 20)
        Me.StatusLabel.Text = "Ready"
        '
        'ConnectionStatusLabel
        '
        Me.ConnectionStatusLabel.Name = "ConnectionStatusLabel"
        Me.ConnectionStatusLabel.Size = New System.Drawing.Size(87, 20)
        Me.ConnectionStatusLabel.Text = "Connected"
        '
        'TableLayoutPanel1
        '
        Me.TableLayoutPanel1.ColumnCount = 4
        Me.TableLayoutPanel1.ColumnStyles.Add(New System.Windows.Forms.ColumnStyle(System.Windows.Forms.SizeType.Percent, 25.0!))
        Me.TableLayoutPanel1.ColumnStyles.Add(New System.Windows.Forms.ColumnStyle(System.Windows.Forms.SizeType.Percent, 25.0!))
        Me.TableLayoutPanel1.ColumnStyles.Add(New System.Windows.Forms.ColumnStyle(System.Windows.Forms.SizeType.Percent, 25.0!))
        Me.TableLayoutPanel1.ColumnStyles.Add(New System.Windows.Forms.ColumnStyle(System.Windows.Forms.SizeType.Percent, 25.0!))
        Me.TableLayoutPanel1.Controls.Add(Me.ActiveVesselsPanel, 0, 0)
        Me.TableLayoutPanel1.Controls.Add(Me.ActiveIncidentsPanel, 1, 0)
        Me.TableLayoutPanel1.Controls.Add(Me.ActiveAlertsPanel, 2, 0)
        Me.TableLayoutPanel1.Controls.Add(Me.SystemStatusPanel, 3, 0)
        Me.TableLayoutPanel1.Dock = System.Windows.Forms.DockStyle.Top
        Me.TableLayoutPanel1.Location = New System.Drawing.Point(0, 28)
        Me.TableLayoutPanel1.Name = "TableLayoutPanel1"
        Me.TableLayoutPanel1.RowCount = 1
        Me.TableLayoutPanel1.RowStyles.Add(New System.Windows.Forms.RowStyle(System.Windows.Forms.SizeType.Percent, 100.0!))
        Me.TableLayoutPanel1.Size = New System.Drawing.Size(1200, 150)
        Me.TableLayoutPanel1.TabIndex = 2
        '
        'ActiveVesselsPanel
        '
        Me.ActiveVesselsPanel.BackColor = System.Drawing.Color.FromArgb(CType(CType(240, Byte), Integer), CType(CType(248, Byte), Integer), CType(CType(255, Byte), Integer))
        Me.ActiveVesselsPanel.BorderStyle = System.Windows.Forms.BorderStyle.FixedSingle
        Me.ActiveVesselsPanel.Controls.Add(Me.ActiveVesselsLabel)
        Me.ActiveVesselsPanel.Controls.Add(Me.Label1)
        Me.ActiveVesselsPanel.Cursor = System.Windows.Forms.Cursors.Hand
        Me.ActiveVesselsPanel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveVesselsPanel.Location = New System.Drawing.Point(3, 3)
        Me.ActiveVesselsPanel.Name = "ActiveVesselsPanel"
        Me.ActiveVesselsPanel.Size = New System.Drawing.Size(294, 144)
        Me.ActiveVesselsPanel.TabIndex = 0
        '
        'ActiveVesselsLabel
        '
        Me.ActiveVesselsLabel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveVesselsLabel.Font = New System.Drawing.Font("Segoe UI", 24.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.ActiveVesselsLabel.ForeColor = System.Drawing.Color.FromArgb(CType(CType(0, Byte), Integer), CType(CType(120, Byte), Integer), CType(CType(215, Byte), Integer))
        Me.ActiveVesselsLabel.Location = New System.Drawing.Point(0, 40)
        Me.ActiveVesselsLabel.Name = "ActiveVesselsLabel"
        Me.ActiveVesselsLabel.Size = New System.Drawing.Size(292, 102)
        Me.ActiveVesselsLabel.TabIndex = 1
        Me.ActiveVesselsLabel.Text = "0"
        Me.ActiveVesselsLabel.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'Label1
        '
        Me.Label1.Dock = System.Windows.Forms.DockStyle.Top
        Me.Label1.Font = New System.Drawing.Font("Segoe UI", 12.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.Label1.Location = New System.Drawing.Point(0, 0)
        Me.Label1.Name = "Label1"
        Me.Label1.Size = New System.Drawing.Size(292, 40)
        Me.Label1.TabIndex = 0
        Me.Label1.Text = "Active Vessels"
        Me.Label1.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'ActiveIncidentsPanel
        '
        Me.ActiveIncidentsPanel.BackColor = System.Drawing.Color.FromArgb(CType(CType(255, Byte), Integer), CType(CType(240, Byte), Integer), CType(CType(240, Byte), Integer))
        Me.ActiveIncidentsPanel.BorderStyle = System.Windows.Forms.BorderStyle.FixedSingle
        Me.ActiveIncidentsPanel.Controls.Add(Me.ActiveIncidentsLabel)
        Me.ActiveIncidentsPanel.Controls.Add(Me.Label2)
        Me.ActiveIncidentsPanel.Cursor = System.Windows.Forms.Cursors.Hand
        Me.ActiveIncidentsPanel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveIncidentsPanel.Location = New System.Drawing.Point(303, 3)
        Me.ActiveIncidentsPanel.Name = "ActiveIncidentsPanel"
        Me.ActiveIncidentsPanel.Size = New System.Drawing.Size(294, 144)
        Me.ActiveIncidentsPanel.TabIndex = 1
        '
        'ActiveIncidentsLabel
        '
        Me.ActiveIncidentsLabel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveIncidentsLabel.Font = New System.Drawing.Font("Segoe UI", 24.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.ActiveIncidentsLabel.ForeColor = System.Drawing.Color.FromArgb(CType(CType(232, Byte), Integer), CType(CType(17, Byte), Integer), CType(CType(35, Byte), Integer))
        Me.ActiveIncidentsLabel.Location = New System.Drawing.Point(0, 40)
        Me.ActiveIncidentsLabel.Name = "ActiveIncidentsLabel"
        Me.ActiveIncidentsLabel.Size = New System.Drawing.Size(292, 102)
        Me.ActiveIncidentsLabel.TabIndex = 1
        Me.ActiveIncidentsLabel.Text = "0"
        Me.ActiveIncidentsLabel.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'Label2
        '
        Me.Label2.Dock = System.Windows.Forms.DockStyle.Top
        Me.Label2.Font = New System.Drawing.Font("Segoe UI", 12.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.Label2.Location = New System.Drawing.Point(0, 0)
        Me.Label2.Name = "Label2"
        Me.Label2.Size = New System.Drawing.Size(292, 40)
        Me.Label2.TabIndex = 0
        Me.Label2.Text = "Active Incidents"
        Me.Label2.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'ActiveAlertsPanel
        '
        Me.ActiveAlertsPanel.BackColor = System.Drawing.Color.FromArgb(CType(CType(255, Byte), Integer), CType(CType(248, Byte), Integer), CType(CType(240, Byte), Integer))
        Me.ActiveAlertsPanel.BorderStyle = System.Windows.Forms.BorderStyle.FixedSingle
        Me.ActiveAlertsPanel.Controls.Add(Me.ActiveAlertsLabel)
        Me.ActiveAlertsPanel.Controls.Add(Me.Label3)
        Me.ActiveAlertsPanel.Cursor = System.Windows.Forms.Cursors.Hand
        Me.ActiveAlertsPanel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveAlertsPanel.Location = New System.Drawing.Point(603, 3)
        Me.ActiveAlertsPanel.Name = "ActiveAlertsPanel"
        Me.ActiveAlertsPanel.Size = New System.Drawing.Size(294, 144)
        Me.ActiveAlertsPanel.TabIndex = 2
        '
        'ActiveAlertsLabel
        '
        Me.ActiveAlertsLabel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.ActiveAlertsLabel.Font = New System.Drawing.Font("Segoe UI", 24.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.ActiveAlertsLabel.ForeColor = System.Drawing.Color.FromArgb(CType(CType(255, Byte), Integer), CType(CType(140, Byte), Integer), CType(CType(0, Byte), Integer))
        Me.ActiveAlertsLabel.Location = New System.Drawing.Point(0, 40)
        Me.ActiveAlertsLabel.Name = "ActiveAlertsLabel"
        Me.ActiveAlertsLabel.Size = New System.Drawing.Size(292, 102)
        Me.ActiveAlertsLabel.TabIndex = 1
        Me.ActiveAlertsLabel.Text = "0"
        Me.ActiveAlertsLabel.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'Label3
        '
        Me.Label3.Dock = System.Windows.Forms.DockStyle.Top
        Me.Label3.Font = New System.Drawing.Font("Segoe UI", 12.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.Label3.Location = New System.Drawing.Point(0, 0)
        Me.Label3.Name = "Label3"
        Me.Label3.Size = New System.Drawing.Size(292, 40)
        Me.Label3.TabIndex = 0
        Me.Label3.Text = "Active Alerts"
        Me.Label3.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'SystemStatusPanel
        '
        Me.SystemStatusPanel.BackColor = System.Drawing.Color.FromArgb(CType(CType(240, Byte), Integer), CType(CType(255, Byte), Integer), CType(CType(240, Byte), Integer))
        Me.SystemStatusPanel.BorderStyle = System.Windows.Forms.BorderStyle.FixedSingle
        Me.SystemStatusPanel.Controls.Add(Me.SystemStatusLabel)
        Me.SystemStatusPanel.Controls.Add(Me.Label4)
        Me.SystemStatusPanel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.SystemStatusPanel.Location = New System.Drawing.Point(903, 3)
        Me.SystemStatusPanel.Name = "SystemStatusPanel"
        Me.SystemStatusPanel.Size = New System.Drawing.Size(294, 144)
        Me.SystemStatusPanel.TabIndex = 3
        '
        'SystemStatusLabel
        '
        Me.SystemStatusLabel.Dock = System.Windows.Forms.DockStyle.Fill
        Me.SystemStatusLabel.Font = New System.Drawing.Font("Segoe UI", 18.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.SystemStatusLabel.ForeColor = System.Drawing.Color.FromArgb(CType(CType(16, Byte), Integer), CType(CType(137, Byte), Integer), CType(CType(62, Byte), Integer))
        Me.SystemStatusLabel.Location = New System.Drawing.Point(0, 40)
        Me.SystemStatusLabel.Name = "SystemStatusLabel"
        Me.SystemStatusLabel.Size = New System.Drawing.Size(292, 102)
        Me.SystemStatusLabel.TabIndex = 1
        Me.SystemStatusLabel.Text = "OPERATIONAL"
        Me.SystemStatusLabel.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'Label4
        '
        Me.Label4.Dock = System.Windows.Forms.DockStyle.Top
        Me.Label4.Font = New System.Drawing.Font("Segoe UI", 12.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.Label4.Location = New System.Drawing.Point(0, 0)
        Me.Label4.Name = "Label4"
        Me.Label4.Size = New System.Drawing.Size(292, 40)
        Me.Label4.TabIndex = 0
        Me.Label4.Text = "System Status"
        Me.Label4.TextAlign = System.Drawing.ContentAlignment.MiddleCenter
        '
        'RecentActivitiesGroupBox
        '
        Me.RecentActivitiesGroupBox.Controls.Add(Me.RecentActivitiesListView)
        Me.RecentActivitiesGroupBox.Dock = System.Windows.Forms.DockStyle.Fill
        Me.RecentActivitiesGroupBox.Font = New System.Drawing.Font("Segoe UI", 12.0!, System.Drawing.FontStyle.Bold, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.RecentActivitiesGroupBox.Location = New System.Drawing.Point(0, 178)
        Me.RecentActivitiesGroupBox.Name = "RecentActivitiesGroupBox"
        Me.RecentActivitiesGroupBox.Size = New System.Drawing.Size(1200, 570)
        Me.RecentActivitiesGroupBox.TabIndex = 3
        Me.RecentActivitiesGroupBox.TabStop = False
        Me.RecentActivitiesGroupBox.Text = "Recent Activities"
        '
        'RecentActivitiesListView
        '
        Me.RecentActivitiesListView.Columns.AddRange(New System.Windows.Forms.ColumnHeader() {Me.ColumnHeader1, Me.ColumnHeader2, Me.ColumnHeader3, Me.ColumnHeader4, Me.ColumnHeader5})
        Me.RecentActivitiesListView.Dock = System.Windows.Forms.DockStyle.Fill
        Me.RecentActivitiesListView.Font = New System.Drawing.Font("Segoe UI", 10.0!, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, CType(0, Byte))
        Me.RecentActivitiesListView.FullRowSelect = True
        Me.RecentActivitiesListView.GridLines = True
        Me.RecentActivitiesListView.HideSelection = False
        Me.RecentActivitiesListView.Location = New System.Drawing.Point(3, 30)
        Me.RecentActivitiesListView.Name = "RecentActivitiesListView"
        Me.RecentActivitiesListView.Size = New System.Drawing.Size(1194, 537)
        Me.RecentActivitiesListView.TabIndex = 0
        Me.RecentActivitiesListView.UseCompatibleStateImageBehavior = False
        Me.RecentActivitiesListView.View = System.Windows.Forms.View.Details
        '
        'ColumnHeader1
        '
        Me.ColumnHeader1.Text = "Incident #"
        Me.ColumnHeader1.Width = 120
        '
        'ColumnHeader2
        '
        Me.ColumnHeader2.Text = "Type"
        Me.ColumnHeader2.Width = 150
        '
        'ColumnHeader3
        '
        Me.ColumnHeader3.Text = "Severity"
        Me.ColumnHeader3.Width = 100
        '
        'ColumnHeader4
        '
        Me.ColumnHeader4.Text = "Status"
        Me.ColumnHeader4.Width = 120
        '
        'ColumnHeader5
        '
        Me.ColumnHeader5.Text = "Date/Time"
        Me.ColumnHeader5.Width = 150
        '
        'MainForm
        '
        Me.AutoScaleDimensions = New System.Drawing.SizeF(8.0!, 16.0!)
        Me.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font
        Me.ClientSize = New System.Drawing.Size(1200, 774)
        Me.Controls.Add(Me.RecentActivitiesGroupBox)
        Me.Controls.Add(Me.TableLayoutPanel1)
        Me.Controls.Add(Me.StatusStrip1)
        Me.Controls.Add(Me.MenuStrip1)
        Me.MainMenuStrip = Me.MenuStrip1
        Me.Name = "MainForm"
        Me.Text = "Maritime Emergency Response System"
        Me.MenuStrip1.ResumeLayout(False)
        Me.MenuStrip1.PerformLayout()
        Me.StatusStrip1.ResumeLayout(False)
        Me.StatusStrip1.PerformLayout()
        Me.TableLayoutPanel1.ResumeLayout(False)
        Me.ActiveVesselsPanel.ResumeLayout(False)
        Me.ActiveIncidentsPanel.ResumeLayout(False)
        Me.ActiveAlertsPanel.ResumeLayout(False)
        Me.SystemStatusPanel.ResumeLayout(False)
        Me.RecentActivitiesGroupBox.ResumeLayout(False)
        Me.ResumeLayout(False)
        Me.PerformLayout()

    End Sub

    Friend WithEvents MenuStrip1 As MenuStrip
    Friend WithEvents FileMenuItem As ToolStripMenuItem
    Friend WithEvents ExitMenuItem As ToolStripMenuItem
    Friend WithEvents VesselMenuItem As ToolStripMenuItem
    Friend WithEvents VesselTrackingMenuItem As ToolStripMenuItem
    Friend WithEvents IncidentMenuItem As ToolStripMenuItem
    Friend WithEvents IncidentManagementMenuItem As ToolStripMenuItem
    Friend WithEvents AlertMenuItem As ToolStripMenuItem
    Friend WithEvents AlertManagementMenuItem As ToolStripMenuItem
    Friend WithEvents StatusStrip1 As StatusStrip
    Friend WithEvents StatusLabel As ToolStripStatusLabel
    Friend WithEvents ConnectionStatusLabel As ToolStripStatusLabel
    Friend WithEvents TableLayoutPanel1 As TableLayoutPanel
    Friend WithEvents ActiveVesselsPanel As Panel
    Friend WithEvents ActiveVesselsLabel As Label
    Friend WithEvents Label1 As Label
    Friend WithEvents ActiveIncidentsPanel As Panel
    Friend WithEvents ActiveIncidentsLabel As Label
    Friend WithEvents Label2 As Label
    Friend WithEvents ActiveAlertsPanel As Panel
    Friend WithEvents ActiveAlertsLabel As Label
    Friend WithEvents Label3 As Label
    Friend WithEvents SystemStatusPanel As Panel
    Friend WithEvents SystemStatusLabel As Label
    Friend WithEvents Label4 As Label
    Friend WithEvents RecentActivitiesGroupBox As GroupBox
    Friend WithEvents RecentActivitiesListView As ListView
    Friend WithEvents ColumnHeader1 As ColumnHeader
    Friend WithEvents ColumnHeader2 As ColumnHeader
    Friend WithEvents ColumnHeader3 As ColumnHeader
    Friend WithEvents ColumnHeader4 As ColumnHeader
    Friend WithEvents ColumnHeader5 As ColumnHeader
End Class
