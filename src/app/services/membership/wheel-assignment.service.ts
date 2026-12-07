import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { WheelAssignment } from '../../models/membership/wheel-assignment';
import { ConfigService } from '../config.service';

@Injectable({
  providedIn: 'root',
})
export class WheelAssignmentService {
  private readonly endpoint: string = '';

  constructor(
    private httpClient: HttpClient,
    private configService: ConfigService,
  ) {
    this.endpoint = this.configService.get('api.endpoint');
  }

  /** All the wheels a member has obtained, oldest first */
  public itemsByMember(memberId: number): Observable<{ items: WheelAssignment[]; total: number }> {
    return this.httpClient.get<{ items: WheelAssignment[]; total: number }>(
      `${this.endpoint}/membership/wheels-assignments`,
      { params: { member_id: memberId, sort: 'assigned_at|asc' } },
    );
  }

  /** Gives several wheels at once (`assigned_at`: unix timestamp in seconds) */
  public bulkCreate(
    items: Pick<WheelAssignment, 'member_id' | 'wheel_id' | 'assigned_at'>[],
  ): Observable<WheelAssignment[]> {
    return this.httpClient.post<WheelAssignment[]>(
      `${this.endpoint}/membership/wheels-assignments/bulk`,
      items,
    );
  }

  public delete(id: number): Observable<unknown> {
    return this.httpClient.delete(`${this.endpoint}/membership/wheels-assignments/${id}`);
  }
}
