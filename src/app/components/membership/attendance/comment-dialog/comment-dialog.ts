import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export type AttendanceCommentDialogData = {
  /** The lesson (hours and title) */
  title: string;
  comment: string;
  /** Read only: the comment is only shown */
  editable: boolean;
};

/**
 * The comment of a lesson at a date: closes with the new comment when it is
 * validated, with nothing otherwise.
 */
@Component({
  selector: 'app-membership-attendance-comment-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  templateUrl: './comment-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceCommentDialog {
  private readonly dialogRef = inject(MatDialogRef<AttendanceCommentDialog, string>);
  readonly data = inject<AttendanceCommentDialogData>(MAT_DIALOG_DATA);
  readonly comment = signal(this.data.comment);

  validate(): void {
    this.dialogRef.close(this.comment());
  }
}
