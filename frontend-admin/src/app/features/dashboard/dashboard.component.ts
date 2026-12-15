import { Component } from '@angular/core';
import { ReportsComponent } from '../reports/reports.component';

@Component({
  selector: 'app-dashboard',
  imports: [ReportsComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {}
